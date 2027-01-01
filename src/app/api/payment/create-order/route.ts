import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { AdminAuthError, verifySignedInUser } from "@/lib/v3AdminServer";

export async function POST(request: NextRequest) {
  try {
    await verifySignedInUser(request);
    if (process.env.DEHAPA_LIVE_PAYMENTS_ENABLED !== "true") {
      return NextResponse.json(
        { error: "Live payment gateway is disabled in staging." },
        { status: 503 }
      );
    }

    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_id || !key_secret) {
      return NextResponse.json({ error: "Payment gateway credentials not configured." }, { status: 500 });
    }

    const { amount, currency = "INR", receipt } = await request.json();
    if (!amount || Number(amount) <= 0) {
      return NextResponse.json({ error: "Valid amount is required" }, { status: 400 });
    }

    const razorpay = new Razorpay({ key_id, key_secret });
    const order = await razorpay.orders.create({
      amount: Math.round(Number(amount) * 100),
      currency,
      receipt: receipt || `receipt_${Date.now()}`,
    });

    return NextResponse.json(order);
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Razorpay Error:", error);
    return NextResponse.json({ error: error.message || "Failed to create order" }, { status: 500 });
  }
}
