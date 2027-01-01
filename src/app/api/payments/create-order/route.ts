import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { AdminAuthError, verifySignedInUser } from "@/lib/v3AdminServer";

export async function POST(req: NextRequest) {
  try {
    await verifySignedInUser(req);
    if (process.env.DEHAPA_LIVE_PAYMENTS_ENABLED !== "true") {
      return NextResponse.json(
        { error: "Live payment gateway is disabled in staging." },
        { status: 503 }
      );
    }

    const key_id = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_id || !key_secret) {
      return NextResponse.json({ error: "Payment gateway credentials not configured." }, { status: 500 });
    }

    const body = await req.json();
    const { amount, type } = body;
    if (!amount || Number(amount) <= 0) {
      return NextResponse.json({ error: "Valid amount is required" }, { status: 400 });
    }

    const razorpay = new Razorpay({ key_id, key_secret });
    const order = await razorpay.orders.create({
      amount: Math.round(Number(amount) * 100),
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      notes: { paymentType: type || "GENERAL" },
    });

    return NextResponse.json(order, { status: 200 });
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Razorpay Error:", error);
    return NextResponse.json(
      { error: "Failed to create Razorpay order", details: error.message },
      { status: 500 }
    );
  }
}
