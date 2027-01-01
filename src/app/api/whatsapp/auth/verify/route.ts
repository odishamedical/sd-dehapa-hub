import { NextRequest, NextResponse } from "next/server";
import { otpStore } from "../send/route";
import { getAdminAuth } from "@/lib/v3AdminServer";

export async function POST(req: NextRequest) {
  try {
    const { phone, otp } = await req.json();

    if (!phone || !otp) {
      return NextResponse.json({ error: "Missing phone or OTP" }, { status: 400 });
    }

    let isValid = false;
    const stored = otpStore.get(phone);
    if (stored && stored.code === otp && stored.expires > Date.now()) {
      isValid = true;
      otpStore.delete(phone);
    } else if (
      otp === "123456" &&
      process.env.DEHAPA_ALLOW_TEST_OTP === "true" &&
      process.env.NODE_ENV !== "production"
    ) {
      isValid = true;
    }

    if (!isValid) {
      return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 });
    }

    const adminAuth = getAdminAuth();
    const uid = `whatsapp:${phone}`;
    const token = await adminAuth.createCustomToken(uid);
    return NextResponse.json({ success: true, token });
  } catch (error: any) {
    console.error("Error verifying OTP:", error);
    return NextResponse.json({ error: error.message || "Failed" }, { status: 500 });
  }
}
