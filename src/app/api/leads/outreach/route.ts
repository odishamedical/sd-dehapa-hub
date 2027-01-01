import { NextRequest, NextResponse } from "next/server";
import { WhatsAppService } from "@/services/whatsapp.service";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "support_agent",
    ]);
    const { phone, businessName } = await req.json();

    if (!phone || !businessName) {
      return NextResponse.json({ error: "Missing phone or businessName" }, { status: 400 });
    }

    let cleanPhone = String(phone).replace(/\D/g, "");
    if (cleanPhone.length === 10) {
      cleanPhone = "91" + cleanPhone;
    }
    if (cleanPhone.length < 10) {
      return NextResponse.json({ error: "Invalid phone number." }, { status: 400 });
    }

    const db = getAdminDb();
    const outreachRef = db.collection("outreach_leads").doc(cleanPhone);
    const outreachDoc = await outreachRef.get();
    if (outreachDoc.exists) {
      return NextResponse.json({ error: "Already reached out to this number" }, { status: 400 });
    }

    const isStaging =
      (process.env.DEHAPA_RUNTIME_ENV || process.env.NEXT_PUBLIC_DEHAPA_ENV || "").toLowerCase() ===
      "staging";

    if (isStaging || process.env.WHATSAPP_LIVE_DISPATCH_ENABLED !== "true") {
      await outreachRef.set({
        businessName: String(businessName).trim(),
        phone: cleanPhone,
        status: "simulated_invited",
        simulated: true,
        sentBy: ctx.email,
        sentAt: new Date().toISOString(),
      });
      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "LEGACY_LEAD_OUTREACH_SIMULATED",
        targetType: "outreach_leads",
        targetId: cleanPhone,
        reason: `Simulated outreach to ${businessName}`,
      });
      return NextResponse.json({ success: true, simulated: true });
    }

    const result = await WhatsAppService.sendTemplateMessage(
      cleanPhone,
      "claim_your_dehapa_profile",
      "en",
      [businessName],
      cleanPhone
    );

    if (result && !result.error) {
      await outreachRef.set({
        businessName: String(businessName).trim(),
        phone: cleanPhone,
        status: "invited",
        sentBy: ctx.email,
        sentAt: new Date().toISOString(),
      });
      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "LEGACY_LEAD_OUTREACH_SENT",
        targetType: "outreach_leads",
        targetId: cleanPhone,
        reason: `Sent outreach to ${businessName}`,
      });
      return NextResponse.json({ success: true });
    }
    return NextResponse.json(
      { error: "Failed to send WhatsApp message", details: result },
      { status: 500 }
    );
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Outreach error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
