import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifySignedInUser } from "@/lib/v3AdminServer";

export async function POST(request: NextRequest) {
  try {
    await verifySignedInUser(request);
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

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json();
    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generatedSignature === razorpay_signature) {
      return NextResponse.json({ success: true, message: "Payment verified successfully" });
    }
    return NextResponse.json(
      { success: false, message: "Payment verification failed" },
      { status: 400 }
    );
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Razorpay Verification Error:", error);
    return NextResponse.json({ error: error.message || "Failed to verify payment" }, { status: 500 });
  }
}
