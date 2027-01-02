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
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "hospital_manager",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const ref = db.collection("hospital_departments").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Department not found." }, { status: 404 });
    }
    const cur = snap.data() as any;

    if (ctx.role === "hospital_manager" && !ctx.assignedHospitalIds.includes(cur.hospitalId)) {
      return NextResponse.json(
        { error: "Forbidden: Department belongs to an unassigned hospital." },
        { status: 403 }
      );
    }

    const isTopAdmin = ["super_admin", "platform_admin"].includes(ctx.role);
    if (!isTopAdmin && (body.approvalStatus !== undefined || body.status === "published")) {
      return NextResponse.json(
        { error: "Forbidden: Only Super Admin / Platform Admin can approve and publish departments." },
        { status: 403 }
      );
    }

    const updates: Record<string, any> = {
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
      version: FieldValue.increment(1),
    };
    if (body.headDoctorName !== undefined) updates.headDoctorName = String(body.headDoctorName).trim();
    if (Array.isArray(body.services)) updates.services = body.services;
    if (isTopAdmin && ["pending", "approved", "rejected"].includes(body.approvalStatus)) {
      updates.approvalStatus = body.approvalStatus;
      if (body.approvalStatus === "approved" && body.status === "published") {
        updates.status = "published";
      } else if (body.approvalStatus === "rejected") {
        updates.status = "draft";
      }
    }
    if (isTopAdmin && ["draft", "published"].includes(body.status)) {
      updates.status = body.status;
    }

    await ref.set(updates, { merge: true });
    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_HOSPITAL_DEPARTMENT",
      targetType: "hospital_departments",
      targetId: id,
      reason: `Updated department ${cur.name}`,
      metadata: {
        status: updates.status || cur.status,
        approvalStatus: updates.approvalStatus || cur.approvalStatus,
      },
    });

    return NextResponse.json({ id, ok: true });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update department." }, { status: 500 });
  }
}
