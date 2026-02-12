// api/capture-order.js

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
    const { orderID } = req.body;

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

    const captureResponse = await fetch(
      `https://api-m.paypal.com/v2/checkout/orders/${orderID}/capture`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!captureResponse.ok) {
        const errorBody = await captureResponse.text();
        console.error("PayPal capture error:", errorBody);
        throw new Error(`PayPal capture failed: ${captureResponse.statusText}`);
    }

    const captureData = await captureResponse.json();

    res.status(200).json(captureData);

  } catch (error) {
    console.error("Error in /api/capture-order:", error);
    res.status(500).json({ error: "An internal server error occurred while capturing the payment." });
  }
}