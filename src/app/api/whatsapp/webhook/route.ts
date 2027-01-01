import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/v3AdminServer";
import { BotService } from "@/services/bot.service";
import { WhatsAppService } from "@/services/whatsapp.service";

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "DEHAPA_WHATSAPP_SECRET_2026";

function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret || !signatureHeader) return false;
  const expected =
    "sha256=" + crypto.createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

// GET request is used by Meta for Webhook Verification
export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode && token) {
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return new NextResponse(challenge, { status: 200 });
    }
    return new NextResponse("Forbidden", { status: 403 });
  }
  return new NextResponse("Bad Request", { status: 400 });
}

// POST request is used by Meta to send actual WhatsApp messages/events
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-hub-signature-256");

    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Unauthorized: Invalid or missing X-Hub-Signature-256 webhook signature." },
        { status: 401 }
      );
    }

    const body = JSON.parse(rawBody);
    const db = getAdminDb();
    const isStaging =
      (process.env.DEHAPA_RUNTIME_ENV || process.env.NEXT_PUBLIC_DEHAPA_ENV || "").toLowerCase() ===
      "staging";

    if (body.object === "whatsapp_business_account") {
      for (const entry of body.entry || []) {
        for (const change of entry.changes || []) {
          try {
            await db
              .collection("whatsapp_debug_logs")
              .doc(`${Date.now()}_WEBHOOK`)
              .set({ payload: JSON.stringify(change.value) });
          } catch (e) {
            console.error("Firebase log error:", e);
          }

          if (change.value && change.value.messages) {
            const from = change.value.messages[0].from;
            try {
              await BotService.handleIncomingMessage(from, change.value.messages[0]);
            } catch (err: any) {
              console.error("Bot Service Error:", err);
              if (!isStaging && process.env.WHATSAPP_LIVE_DISPATCH_ENABLED === "true") {
                await WhatsAppService.sendTextMessage(from, "Bot Crashed: " + err.message);
              }
            }
          } else if (change.value && change.value.statuses) {
            const statusObj = change.value.statuses[0];
            const recipientId = statusObj.recipient_id;
            const status = statusObj.status;
            try {
              await db
                .collection("outreach_leads")
                .doc(recipientId)
                .set(
                  {
                    deliveryStatus: status,
                    deliveryTimestamp: statusObj.timestamp,
                  },
                  { merge: true }
                );
            } catch (e) {
              console.error("Failed to update delivery status in DB:", e);
            }
          }
        }
      }
      return NextResponse.json({ status: "success" }, { status: 200 });
    }
    return new NextResponse("Not Found", { status: 404 });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
