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
      "district_manager",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const ref = db.collection("emergencies").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Emergency listing not found." }, { status: 404 });
    }
    const cur = snap.data() as any;

    if (
      ctx.role === "district_manager" &&
      !ctx.assignedDistricts.includes(cur.district || "")
    ) {
      return NextResponse.json(
        { error: "Forbidden: Emergency listing is outside your assigned district." },
        { status: 403 }
      );
    }

    const updates: Record<string, any> = {
      availabilityNote: "Contact directly by phone — real-time availability not claimed",
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (body.status === "active" || body.status === "inactive") updates.status = body.status;
    if (body.showOnHomepage !== undefined) updates.showOnHomepage = Boolean(body.showOnHomepage);
    if (body.phone !== undefined) updates.phone = String(body.phone).trim();
    if (body.serviceAreas !== undefined) updates.serviceAreas = String(body.serviceAreas).trim();
    if (body.contactVerifiedDate !== undefined)
      updates.contactVerifiedDate = String(body.contactVerifiedDate).trim();

    await ref.set(updates, { merge: true });
    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_EMERGENCY_LISTING",
      targetType: "emergencies",
      targetId: id,
      reason: `Updated emergency listing ${cur.name}`,
      metadata: updates,
    });

    return NextResponse.json({ id, status: updates.status || cur.status });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update emergency listing." }, { status: 500 });
  }
}
