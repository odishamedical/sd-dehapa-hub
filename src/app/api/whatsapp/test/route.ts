import { NextRequest, NextResponse } from "next/server";
import { BotService } from "@/services/bot.service";
import { AdminAuthError, getAdminDb, verifyAdminRequest } from "@/lib/v3AdminServer";

export async function GET(req: NextRequest) {
  try {
    if (process.env.DEHAPA_ALLOW_DEBUG_ROUTES !== "true") {
      return NextResponse.json(
        { error: "Forbidden: WhatsApp test endpoint is disabled." },
        { status: 403 }
      );
    }
    await verifyAdminRequest(req, ["super_admin"]);

    const searchParams = req.nextUrl.searchParams;
    const to = searchParams.get("to");

    if (to === "debug") {
      const db = getAdminDb();
      const docs = await db.collection("whatsapp_debug_logs").limit(10).get();
      const logs = docs.docs.map((d) => ({ id: d.id, data: d.data() }));
      return NextResponse.json({ success: true, logs });
    }

    if (!to) {
      return NextResponse.json({ error: "Missing 'to' parameter" }, { status: 400 });
    }

    await BotService.handleIncomingMessage(to, {
      from: to,
      type: "interactive",
      interactive: {
        type: "button_reply",
        button_reply: {
          id: "btn_doctors",
          title: "Find a Doctor",
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: "Simulated btn_doctors click!",
    });
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: error.message || "Failed" }, { status: 500 });
  }
}
