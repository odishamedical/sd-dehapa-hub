import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, getAdminDb, verifyAdminRequest } from "@/lib/v3AdminServer";

export async function PATCH(req: NextRequest) {
  try {
    await verifyAdminRequest(req, ["super_admin", "platform_admin", "support_agent"]);
    const { phoneNumber, state } = await req.json();

    if (!phoneNumber || !state) {
      return NextResponse.json({ error: "Missing phoneNumber or state" }, { status: 400 });
    }

    const db = getAdminDb();
    await db.collection("whatsapp_sessions").doc(String(phoneNumber)).set({ state }, { merge: true });

    return NextResponse.json({ success: true, state });
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Error updating session:", error);
    return NextResponse.json({ error: error.message || "Failed" }, { status: 500 });
  }
}
