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
      "ads_manager",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const ref = db.collection("ad_campaigns").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Ad campaign not found." }, { status: 404 });
    }

    const updates: Record<string, any> = {
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (["active", "paused", "scheduled"].includes(body.status)) updates.status = body.status;
    if (body.startDate !== undefined) updates.startDate = String(body.startDate);
    if (body.endDate !== undefined) updates.endDate = String(body.endDate);
    if (body.placementSlot !== undefined) updates.placementSlot = String(body.placementSlot);
    if (body.adSenseUnitId !== undefined) updates.adSenseUnitId = String(body.adSenseUnitId).trim();

    await ref.set(updates, { merge: true });
    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_AD_CAMPAIGN",
      targetType: "ad_campaigns",
      targetId: id,
      reason: `Updated ad campaign (${updates.status || "fields"})`,
      metadata: updates,
    });

    return NextResponse.json({ id, status: updates.status || (snap.data() as any).status });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update ad campaign." }, { status: 500 });
  }
}
