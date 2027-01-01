import { NextRequest, NextResponse } from "next/server";
import { WhatsAppService } from "@/services/whatsapp.service";
import { BotService } from "@/services/bot.service";
import { AdminAuthError, verifyAdminRequest, writeAuditEvent } from "@/lib/v3AdminServer";

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "support_agent",
    ]);
    const { to, text, messageType, templateName, parameters, buttonUrlParameter } = await req.json();

    if (!to || (!text && !templateName)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const isStaging =
      (process.env.DEHAPA_RUNTIME_ENV || process.env.NEXT_PUBLIC_DEHAPA_ENV || "").toLowerCase() ===
      "staging";

    if (isStaging || process.env.WHATSAPP_LIVE_DISPATCH_ENABLED !== "true") {
      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "LEGACY_WHATSAPP_SEND_SIMULATED",
        targetType: "whatsapp_sessions",
        targetId: String(to),
        reason: `Simulated WhatsApp send (${messageType === "template" ? templateName : "text"})`,
      });
      return NextResponse.json({ success: true, simulated: true });
    }

    let response;
    if (messageType === "template" && templateName) {
      response = await WhatsAppService.sendTemplateMessage(
        to,
        templateName,
        "en",
        parameters,
        buttonUrlParameter
      );
      await BotService.logMessage(to, "admin", `[TEMPLATE: ${templateName}]`);
    } else {
      response = await WhatsAppService.sendTextMessage(to, text);
      await BotService.logMessage(to, "admin", text);
    }

    if (response?.error) {
      return NextResponse.json(
        { error: "WhatsApp API Error", details: response.data },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Error sending message:", error);
    return NextResponse.json({ error: error.message || "Failed" }, { status: 500 });
  }
}
