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

export async function GET(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "support_agent",
    ]);
    const db = getAdminDb();

    const kind = req.nextUrl.searchParams.get("kind") || "ALL";
    const status = req.nextUrl.searchParams.get("status") || "ALL";

    const [inqSnap, invSnap] = await Promise.all([
      db.collection("inquiries").orderBy("createdAt", "desc").limit(150).get(),
      db.collection("onboarding_invitations").orderBy("createdAt", "desc").limit(100).get(),
    ]);

    let inquiries = inqSnap.docs.map((d) => {
      const data = d.data() as any;
      const consentEvidence = data.consentEvidence || {
        whatsappConsent: Boolean(data.whatsappConsent),
        consentSubject: data.contactName || data.contactPhone || "",
        consentTimestamp: data.consentTimestamp || null,
        consentMethod: data.consentMethod || (data.whatsappConsent ? "portal_intake_form" : "none"),
        consentScope: data.consentScope || "inquiry_followup",
        consentWithdrawnAt: data.consentWithdrawnAt || null,
      };
      return {
        id: d.id,
        inquiryType: data.inquiryType || "patient_inquiry",
        contactName: data.contactName || "",
        contactPhone: data.contactPhone || "",
        contactEmail: data.contactEmail || "",
        district: data.district || "",
        subject: data.subject || "",
        message: data.message || "",
        whatsappConsent: Boolean(data.whatsappConsent) && !consentEvidence.consentWithdrawnAt,
        consentEvidence,
        assignedToUid: data.assignedToUid || "",
        assignedToEmail: data.assignedToEmail || "",
        assignedTeam: data.assignedTeam || "",
        status: data.status || "open",
        communicationHistory: Array.isArray(data.communicationHistory)
          ? data.communicationHistory
          : [],
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      };
    });

    if (ctx.role === "support_agent") {
      inquiries = inquiries.filter((i) => isAssignedToAgent(i, ctx as any));
    }

    if (kind !== "ALL") {
      inquiries = inquiries.filter((i) => i.inquiryType === kind);
    }
    if (status !== "ALL") {
      inquiries = inquiries.filter((i) => i.status === status);
    }

    let invitations = invSnap.docs.map((d) => {
      const data = d.data() as any;
      const consentEvidence = data.consentEvidence || {
        whatsappConsent: Boolean(data.whatsappConsent),
        consentSubject: data.doctorName || data.phone || "",
        consentTimestamp: data.consentTimestamp || null,
        consentMethod: data.consentMethod || (data.whatsappConsent ? "portal_intake_form" : "none"),
        consentScope: data.consentScope || "doctor_onboarding_outreach",
        consentWithdrawnAt: data.consentWithdrawnAt || null,
      };
      return {
        id: d.id,
        doctorName: data.doctorName || "",
        specialty: data.specialty || "",
        district: data.district || "",
        phone: data.phone || "",
        inviteCode: data.inviteCode || "",
        whatsappConsent: Boolean(data.whatsappConsent) && !consentEvidence.consentWithdrawnAt,
        consentEvidence,
        assignedToUid: data.assignedToUid || "",
        assignedToEmail: data.assignedToEmail || "",
        assignedTeam: data.assignedTeam || "",
        status: data.status || "draft",
        createdBy: data.createdBy || "",
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      };
    });

    if (ctx.role === "support_agent") {
      invitations = invitations.filter((inv) => isAssignedToAgent(inv, ctx as any));
    }

    return NextResponse.json({
      inquiries,
      invitations,
      whatsappLiveDispatchEnabled: false,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load inquiries and invitations." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "support_agent",
    ]);
    const body = await req.json();
    const db = getAdminDb();
    const nowIso = new Date().toISOString();

    if (body.recordKind === "invitation") {
      const doctorName = String(body.doctorName || "").trim();
      const district = String(body.district || "Sambalpur").trim();
      const phone = String(body.phone || "").trim();
      if (!doctorName || !phone) {
        return NextResponse.json(
          { error: "doctorName and phone are required for onboarding invitations." },
          { status: 400 }
        );
      }

      const hasConsent = Boolean(body.whatsappConsent);
      const consentEvidence = {
        whatsappConsent: hasConsent,
        consentSubject: String(body.consentSubject || `${doctorName} (${phone})`).trim(),
        consentTimestamp: hasConsent ? nowIso : null,
        consentMethod: hasConsent
          ? String(body.consentMethod || "portal_intake_form").trim()
          : "none",
        consentScope: String(body.consentScope || "doctor_onboarding_outreach").trim(),
        consentWithdrawnAt: null,
        consentWithdrawnBy: null,
      };

      const assignedToEmail =
        ctx.role === "support_agent"
          ? ctx.email
          : String(body.assignedToEmail || "").trim();
      const assignedToUid =
        ctx.role === "support_agent"
          ? ctx.uid
          : String(body.assignedToUid || "").trim();

      const id = `invt-${Date.now().toString(36)}`;
      const inviteCode = `DEH-STG-${Math.floor(10000 + Math.random() * 90000)}`;
      await db.collection("onboarding_invitations").doc(id).set({
        doctorName,
        specialty: String(body.specialty || "General Medicine").trim(),
        district,
        phone,
        inviteCode,
        whatsappConsent: hasConsent,
        consentEvidence,
        assignedToUid,
        assignedToEmail,
        assignedTeam: String(body.assignedTeam || "").trim(),
        status: "staged",
        whatsappLiveDispatchEnabled: false,
        createdBy: ctx.email,
        createdAt: FieldValue.serverTimestamp(),
      });

      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "CREATE_DOCTOR_INVITATION",
        targetType: "onboarding_invitations",
        targetId: id,
        reason: `Created synthetic doctor onboarding invite for ${doctorName}`,
        metadata: { inviteCode, district, whatsappConsent: hasConsent },
      });

      return NextResponse.json({ id, inviteCode, status: "staged" }, { status: 201 });
    }

    const inquiryType =
      body.inquiryType === "provider_inquiry" ? "provider_inquiry" : "patient_inquiry";
    const contactName = String(body.contactName || "").trim();
    const subject = String(body.subject || "").trim();
    if (!contactName || !subject) {
      return NextResponse.json(
        { error: "contactName and subject are required." },
        { status: 400 }
      );
    }

    const contactPhone = String(body.contactPhone || "").trim();
    const hasConsent = Boolean(body.whatsappConsent);
    const consentEvidence = {
      whatsappConsent: hasConsent,
      consentSubject: String(
        body.consentSubject || (contactPhone ? `${contactName} (${contactPhone})` : contactName)
      ).trim(),
      consentTimestamp: hasConsent ? nowIso : null,
      consentMethod: hasConsent
        ? String(body.consentMethod || "portal_intake_form").trim()
        : "none",
      consentScope: String(body.consentScope || "inquiry_followup").trim(),
      consentWithdrawnAt: null,
      consentWithdrawnBy: null,
    };

    const assignedToEmail =
      ctx.role === "support_agent"
        ? ctx.email
        : String(body.assignedToEmail || "").trim();
    const assignedToUid =
      ctx.role === "support_agent"
        ? ctx.uid
        : String(body.assignedToUid || "").trim();
    const assignedTeam = String(body.assignedTeam || "").trim();

    const id = `inq-${Date.now().toString(36)}`;

    // Server-controlled append-only communicationHistory (ignores any client-supplied array)
    const initialHistory: Record<string, any>[] = [
      {
        entryId: `hist-${Date.now().toString(36)}-1`,
        channel: "portal_intake",
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        note: `Inquiry logged: ${subject}`,
        at: nowIso,
      },
    ];
    if (hasConsent) {
      initialHistory.push({
        entryId: `hist-${Date.now().toString(36)}-2`,
        channel: "consent_recorded",
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        note: `Consent recorded (${consentEvidence.consentMethod}) for scope "${consentEvidence.consentScope}" by ${consentEvidence.consentSubject}`,
        at: nowIso,
      });
    }

    await db.collection("inquiries").doc(id).set({
      inquiryType,
      contactName,
      contactPhone,
      contactEmail: String(body.contactEmail || "").trim(),
      district: String(body.district || "Sambalpur").trim(),
      subject,
      message: String(body.message || "").trim(),
      whatsappConsent: hasConsent,
      consentEvidence,
      assignedToUid,
      assignedToEmail,
      assignedTeam,
      status: "open",
      communicationHistory: initialHistory,
      createdBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_INQUIRY",
      targetType: "inquiries",
      targetId: id,
      reason: `Logged ${inquiryType}: ${subject}`,
      metadata: {
        inquiryType,
        whatsappConsent: hasConsent,
        consentMethod: consentEvidence.consentMethod,
        consentScope: consentEvidence.consentScope,
        assignedToEmail,
      },
    });

    return NextResponse.json({ id, status: "open" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create inquiry/invitation." }, { status: 500 });
  }
}
