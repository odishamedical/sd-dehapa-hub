import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifySignedInUser } from "@/lib/v3AdminServer";

export async function POST(req: NextRequest) {
  try {
    await verifySignedInUser(req);
    if (process.env.DEHAPA_LIVE_PAYMENTS_ENABLED !== "true") {
      return NextResponse.json(
        { error: "Live payment verification is disabled in staging." },
        { status: 503 }
      );
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return NextResponse.json({ error: "Payment secret not configured." }, { status: 500 });
    }

    const body = await req.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generatedSignature === razorpay_signature) {
      return NextResponse.json(
        { message: "Payment verified successfully", verified: true },
        { status: 200 }
      );
    }
    return NextResponse.json(
      { error: "Invalid payment signature", verified: false },
      { status: 400 }
    );
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Payment Verification Error:", error);
    return NextResponse.json(
      { error: "Verification failed", details: error.message },
      { status: 500 }
    );
  }
}
