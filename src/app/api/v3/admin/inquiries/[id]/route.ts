import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

function isAssignedToAgent(
  record: Record<string, any>,
  ctx: { uid: string; email: string; assignedTeam?: string }
): boolean {
  const recUid = String(record.assignedToUid || "").trim();
  const recEmail = String(record.assignedToEmail || "").trim().toLowerCase();
  const recTeam = String(record.assignedTeam || "").trim().toLowerCase();
  const agentEmail = String(ctx.email || "").trim().toLowerCase();
  const agentTeam = String((ctx as any).assignedTeam || "").trim().toLowerCase();

  if (recUid && recUid === ctx.uid) return true;
  if (recEmail && agentEmail && recEmail === agentEmail) return true;
  if (recTeam && agentTeam && recTeam === agentTeam) return true;
  return false;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "support_agent",
    ]);
    const { id } = await context.params;
    const db = getAdminDb();

    const snap = await db.collection("inquiries").doc(id).get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    }
    const data = snap.data() as any;

    if (ctx.role === "support_agent" && !isAssignedToAgent(data, ctx as any)) {
      return NextResponse.json(
        { error: "Forbidden: Support agents can only access assigned inquiries." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      id: snap.id,
      ...data,
      whatsappLiveDispatchEnabled: false,
      createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : null,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load inquiry." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "support_agent",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const ref = db.collection("inquiries").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    }
    const cur = snap.data() as any;

    // Enforce support_agent isolation: cannot access or modify unassigned/cross-assigned inquiries
    if (ctx.role === "support_agent" && !isAssignedToAgent(cur, ctx as any)) {
      return NextResponse.json(
        { error: "Forbidden: Support agents can only access or modify inquiries assigned to them or their team." },
        { status: 403 }
      );
    }

    // Never accept client-supplied communicationHistory (append-only integrity)
    const existingHistory: Record<string, any>[] = Array.isArray(cur.communicationHistory)
      ? [...cur.communicationHistory]
      : [];
    const nowIso = new Date().toISOString();

    const updates: Record<string, any> = {
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
    };

    const existingConsent = cur.consentEvidence || {
      whatsappConsent: Boolean(cur.whatsappConsent),
      consentSubject: cur.contactName || "",
      consentTimestamp: cur.whatsappConsent ? nowIso : null,
      consentMethod: cur.whatsappConsent ? "portal_intake_form" : "none",
      consentScope: "inquiry_followup",
      consentWithdrawnAt: null,
      consentWithdrawnBy: null,
    };

    // 1. Explicit Consent Withdrawal
    if (body.action === "withdraw_consent" || body.withdrawConsent === true) {
      const updatedConsent = {
        ...existingConsent,
        whatsappConsent: false,
        consentWithdrawnAt: nowIso,
        consentWithdrawnBy: ctx.email,
      };
      updates.whatsappConsent = false;
      updates.consentEvidence = updatedConsent;
      existingHistory.push({
        entryId: `hist-${Date.now().toString(36)}`,
        channel: "consent_withdrawn",
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        note: `WhatsApp consent withdrawn at ${nowIso} (subject: ${updatedConsent.consentSubject || cur.contactName})`,
        at: nowIso,
      });
      updates.communicationHistory = existingHistory;

      await ref.set(updates, { merge: true });
      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "WITHDRAW_WHATSAPP_CONSENT",
        targetType: "inquiries",
        targetId: id,
        reason: `Withdrew WhatsApp consent for ${cur.contactName}`,
        metadata: {
          consentSubject: updatedConsent.consentSubject,
          consentWithdrawnAt: nowIso,
        },
      });

      return NextResponse.json({
        id,
        whatsappConsent: false,
        consentWithdrawnAt: nowIso,
      });
    }

    // 2. Consent Recording (only if explicitly granted with evidence)
    if (body.action === "record_consent" || body.whatsappConsent === true) {
      const updatedConsent = {
        whatsappConsent: true,
        consentSubject: String(body.consentSubject || existingConsent.consentSubject || cur.contactName).trim(),
        consentTimestamp: nowIso,
        consentMethod: String(body.consentMethod || "verbal_recorded").trim(),
        consentScope: String(body.consentScope || existingConsent.consentScope || "inquiry_followup").trim(),
        consentWithdrawnAt: null,
        consentWithdrawnBy: null,
      };
      updates.whatsappConsent = true;
      updates.consentEvidence = updatedConsent;
      existingHistory.push({
        entryId: `hist-${Date.now().toString(36)}`,
        channel: "consent_recorded",
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        note: `Consent recorded (${updatedConsent.consentMethod}) for scope "${updatedConsent.consentScope}"`,
        at: nowIso,
      });
    } else if (body.whatsappConsent === false) {
      updates.whatsappConsent = false;
      updates.consentEvidence = {
        ...existingConsent,
        whatsappConsent: false,
        consentWithdrawnAt: nowIso,
        consentWithdrawnBy: ctx.email,
      };
      existingHistory.push({
        entryId: `hist-${Date.now().toString(36)}`,
        channel: "consent_withdrawn",
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        note: `WhatsApp consent disabled/withdrawn at ${nowIso}`,
        at: nowIso,
      });
    }

    // 3. Consent-based WhatsApp outreach simulation (NEVER sends real WhatsApp messages)
    if (body.action === "send_outreach") {
      const effectiveConsent =
        updates.whatsappConsent !== undefined
          ? updates.whatsappConsent
          : Boolean(cur.whatsappConsent) && !existingConsent.consentWithdrawnAt;
      if (!effectiveConsent) {
        return NextResponse.json(
          {
            error:
              "Blocked: Explicit WhatsApp opt-in consent is missing or has been withdrawn.",
          },
          { status: 400 }
        );
      }
      const outreachText = String(body.outreachMessage || "").trim();
      if (!outreachText) {
        return NextResponse.json(
          { error: "outreachMessage is required." },
          { status: 400 }
        );
      }
      existingHistory.push({
        entryId: `hist-${Date.now().toString(36)}`,
        channel: "whatsapp_staging_simulated",
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        note: `[SIMULATED - NOT SENT] ${outreachText}`,
        at: nowIso,
      });
      updates.communicationHistory = existingHistory;

      await ref.set(updates, { merge: true });
      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "SIMULATE_WHATSAPP_OUTREACH",
        targetType: "inquiries",
        targetId: id,
        reason: `Simulated consent-verified WhatsApp outreach for ${cur.contactName}`,
        metadata: {
          liveDispatch: false,
          consentTimestamp: (updates.consentEvidence || existingConsent).consentTimestamp,
          consentScope: (updates.consentEvidence || existingConsent).consentScope,
        },
      });

      return NextResponse.json({
        id,
        simulated: true,
        whatsappLiveDispatchEnabled: false,
      });
    }

    // 4. Assignment & Status Updates
    if (body.assignedToEmail !== undefined || body.assignedToUid !== undefined || body.assignedTeam !== undefined) {
      if (ctx.role === "support_agent") {
        return NextResponse.json(
          { error: "Forbidden: Only Super Admin or Platform Admin can reassign inquiries." },
          { status: 403 }
        );
      }
      if (body.assignedToEmail !== undefined) {
        updates.assignedToEmail = String(body.assignedToEmail).trim();
      }
      if (body.assignedToUid !== undefined) {
        updates.assignedToUid = String(body.assignedToUid).trim();
      }
      if (body.assignedTeam !== undefined) {
        updates.assignedTeam = String(body.assignedTeam).trim();
      }
      existingHistory.push({
        entryId: `hist-${Date.now().toString(36)}`,
        channel: "assignment",
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        note: `Assigned follow-up to ${updates.assignedToEmail || updates.assignedTeam || "Unassigned"}`,
        at: nowIso,
      });
    }

    if (["open", "in_progress", "resolved", "closed"].includes(body.status)) {
      updates.status = body.status;
      existingHistory.push({
        entryId: `hist-${Date.now().toString(36)}`,
        channel: "status",
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        note: `Status updated → ${body.status}`,
        at: nowIso,
      });
    }

    updates.communicationHistory = existingHistory;
    await ref.set(updates, { merge: true });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_INQUIRY",
      targetType: "inquiries",
      targetId: id,
      reason: `Updated inquiry ${id}`,
      metadata: {
        status: updates.status || cur.status,
        assignedToEmail: updates.assignedToEmail ?? cur.assignedToEmail,
      },
    });

    return NextResponse.json({ id, status: updates.status || cur.status });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update inquiry." }, { status: 500 });
  }
}
