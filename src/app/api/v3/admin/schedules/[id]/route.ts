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

    const ref = db.collection("opd_schedules").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "OPD schedule not found." }, { status: 404 });
    }
    const cur = snap.data() as any;

    if (ctx.role === "hospital_manager" && !ctx.assignedHospitalIds.includes(cur.hospitalId)) {
      return NextResponse.json(
        { error: "Forbidden: Schedule belongs to an unassigned hospital." },
        { status: 403 }
      );
    }

    const isTopAdmin = ["super_admin", "platform_admin"].includes(ctx.role);
    if (!isTopAdmin && body.status === "approved") {
      return NextResponse.json(
        { error: "Forbidden: Only Super Admin / Platform Admin can approve OPD schedules." },
        { status: 403 }
      );
    }

    const updates: Record<string, any> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (Array.isArray(body.days)) updates.days = body.days;
    if (body.startTime !== undefined) updates.startTime = String(body.startTime);
    if (body.endTime !== undefined) updates.endTime = String(body.endTime);
    if (body.roomNo !== undefined) updates.roomNo = String(body.roomNo);

    if (isTopAdmin && ["draft", "approved"].includes(body.status)) {
      updates.status = body.status;
      if (body.status === "approved") {
        updates.approvedBy = ctx.email;
        updates.approvedAt = FieldValue.serverTimestamp();
      }
    }

    const history = Array.isArray(cur.history) ? [...cur.history] : [];
    history.push({
      action: updates.status === "approved" ? "APPROVED" : "UPDATED",
      actorEmail: ctx.email,
      note: body.note || `Updated schedule (${updates.status || cur.status})`,
      at: new Date().toISOString(),
    });
    updates.history = history;

    await ref.set(updates, { merge: true });
    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: updates.status === "approved" ? "APPROVE_OPD_SCHEDULE" : "UPDATE_OPD_SCHEDULE",
      targetType: "opd_schedules",
      targetId: id,
      reason: `Updated OPD schedule for ${cur.doctorName}`,
      metadata: { status: updates.status || cur.status },
    });

    return NextResponse.json({ id, status: updates.status || cur.status });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update OPD schedule." }, { status: 500 });
  }
}
