import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

export async function GET(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "hospital_manager",
      "clinician",
    ]);
    const db = getAdminDb();

    const snap = await db.collection("patient_referrals").orderBy("createdAt", "desc").limit(150).get();
    let referrals = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        patientUid: data.patientUid || "",
        patientName: data.patientName || "",
        fromDoctorId: data.fromDoctorId || "",
        fromDoctorName: data.fromDoctorName || "",
        toTargetId: data.toTargetId || "",
        toTargetName: data.toTargetName || "",
        recipientUid: data.recipientUid || "",
        reasonSummary: data.reasonSummary || "",
        status: data.status || "pending",
        history: Array.isArray(data.history) ? data.history : [],
      };
    });

    // Clinicians only see referrals addressed to them or created by them
    if (ctx.role === "clinician") {
      referrals = referrals.filter(
        (r) => r.recipientUid === ctx.uid || r.fromDoctorId === ctx.uid
      );
    }

    return NextResponse.json({ referrals });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load patient referrals." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin", "clinician"]);
    const body = await req.json();
    const db = getAdminDb();

    const patientUid = String(body.patientUid || "syn-patient-001").trim();
    const patientName = String(body.patientName || "Synthetic Patient").trim();
    const toTargetId = String(body.toTargetId || "").trim();
    const toTargetName = String(body.toTargetName || toTargetId).trim();
    const recipientUid = String(body.recipientUid || "").trim();
    const reasonSummary = String(body.reasonSummary || "").trim();

    if (!toTargetId || !recipientUid || !reasonSummary) {
      return NextResponse.json(
        { error: "toTargetId, recipientUid, and reasonSummary are required." },
        { status: 400 }
      );
    }

    const id = `ref-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();

    await db.collection("patient_referrals").doc(id).set({
      patientUid,
      patientName,
      fromDoctorId: ctx.uid,
      fromDoctorName: ctx.email,
      toTargetId,
      toTargetName,
      recipientUid,
      reasonSummary,
      status: "pending",
      history: [{ action: "REFERRED", actorEmail: ctx.email, note: `Referred to ${toTargetName}`, at: nowIso }],
      createdAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_PATIENT_REFERRAL",
      targetType: "patient_referrals",
      targetId: id,
      reason: `Referral created for ${patientName} -> ${toTargetName}`,
      metadata: { toTargetId, recipientUid },
    });

    return NextResponse.json({ id, status: "pending" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create referral." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin", "clinician"]);
    const body = await req.json();
    const db = getAdminDb();

    const id = String(body.id || "").trim();
    const status = String(body.status || "").trim();
    if (!id || !["accepted", "completed", "declined"].includes(status)) {
      return NextResponse.json({ error: "Valid referral id and status are required." }, { status: 400 });
    }

    const ref = db.collection("patient_referrals").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Referral not found." }, { status: 404 });
    }
    const cur = snap.data() as any;

    if (ctx.role === "clinician" && cur.recipientUid !== ctx.uid) {
      return NextResponse.json(
        { error: "Forbidden: Only the authorized recipient clinician can accept or decline this referral." },
        { status: 403 }
      );
    }

    const history = Array.isArray(cur.history) ? [...cur.history] : [];
    history.push({
      action: status.toUpperCase(),
      actorEmail: ctx.email,
      note: body.note || `Referral ${status}`,
      at: new Date().toISOString(),
    });

    await ref.set({ status, history, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_PATIENT_REFERRAL",
      targetType: "patient_referrals",
      targetId: id,
      reason: `Referral ${id} -> ${status}`,
      metadata: { status },
    });

    return NextResponse.json({ id, status });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update referral." }, { status: 500 });
  }
}
