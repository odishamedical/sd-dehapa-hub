import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Super Admin / Platform Admin retains authority over doctor affiliation approvals
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const action = body.action as "approve" | "reject";
    const note = String(body.note || "").trim();
    if (!["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "Invalid affiliation action." }, { status: 400 });
    }

    const ref = db.collection("doctor_affiliations").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Affiliation not found." }, { status: 404 });
    }
    const cur = snap.data() as any;
    const nextStatus = action === "approve" ? "approved" : "rejected";
    const history = Array.isArray(cur.history) ? [...cur.history] : [];
    history.push({
      action: action.toUpperCase(),
      actorEmail: ctx.email,
      note: note || `Affiliation ${nextStatus}`,
      at: new Date().toISOString(),
    });

    await ref.set(
      {
        status: nextStatus,
        history,
        reviewedBy: ctx.email,
        reviewedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: action === "approve" ? "APPROVE_DOCTOR_AFFILIATION" : "REJECT_DOCTOR_AFFILIATION",
      targetType: "doctor_affiliations",
      targetId: id,
      reason: note || `Affiliation ${nextStatus} for ${cur.doctorName}`,
      metadata: { doctorProviderId: cur.doctorProviderId, hospitalId: cur.hospitalId },
    });

    return NextResponse.json({ id, status: nextStatus });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to review affiliation." }, { status: 500 });
  }
}
