// api/create-order.js

import fetch from "node-fetch";

// IMPORTANT: Replace this with your actual production frontend domain
const ALLOWED_ORIGIN = 'https://njenga993.github.io/SeedSavers/';

export default async function handler(req, res) {
  // --- 1. Set CORS Headers ---
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // --- 2. Handle Preflight Request ---
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // --- 3. Handle the Actual POST Request ---
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { amount } = req.body;

    const auth = Buffer.from(
      `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_SECRET}`
    ).toString("base64");

    const tokenResponse = await fetch(
      "https://api-m.paypal.com/v1/oauth2/token",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "grant_type=client_credentials",
      }
    );

    if (!tokenResponse.ok) {
        throw new Error(`PayPal auth failed: ${tokenResponse.statusText}`);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    const orderResponse = await fetch(
      "https://api-m.paypal.com/v2/checkout/orders",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [
            {
              amount: {
                currency_code: "USD",
                value: amount,
              },
            },
          ],
        }),
      }
    );

    if (!orderResponse.ok) {
        const errorBody = await orderResponse.text();
        console.error("PayPal order creation error:", errorBody);
        throw new Error(`PayPal order creation failed: ${orderResponse.statusText}`);
    }

    const orderData = await orderResponse.json();

    res.status(200).json({ id: orderData.id });

  } catch (error) {
    console.error("Error in /api/create-order:", error);
    res.status(500).json({ error: "An internal server error occurred while creating the order." });
  }
}