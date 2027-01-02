import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";
import { SUBSCRIPTION_TIER_PRICING_INR, SubscriptionTier } from "@/lib/v3BatchFSchema";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const ref = db.collection("subscriptions").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
    }
    const cur = snap.data() as any;

    const updates: Record<string, any> = {
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
    };
    const notes: string[] = [];

    if (["free", "growth", "enterprise"].includes(body.tier) && body.tier !== cur.tier) {
      const nextTier = body.tier as SubscriptionTier;
      updates.tier = nextTier;
      updates.monthlyFeeInr = SUBSCRIPTION_TIER_PRICING_INR[nextTier];
      notes.push(`Plan changed: ${cur.tier} → ${nextTier} (₹${updates.monthlyFeeInr}/mo)`);
    }
    if (["active", "expired", "cancelled"].includes(body.status) && body.status !== cur.status) {
      updates.status = body.status;
      notes.push(`Status changed: ${cur.status} → ${body.status}`);
    }
    if (body.endDate !== undefined) updates.endDate = String(body.endDate);

    const history = Array.isArray(cur.history) ? [...cur.history] : [];
    history.push({
      action: "UPDATED",
      actorEmail: ctx.email,
      note: body.note || notes.join("; ") || "Updated subscription",
      at: new Date().toISOString(),
    });
    updates.history = history;

    await ref.set(updates, { merge: true });
    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_SUBSCRIPTION",
      targetType: "subscriptions",
      targetId: id,
      reason: notes.join("; ") || `Updated subscription ${id}`,
      metadata: { tier: updates.tier || cur.tier, status: updates.status || cur.status },
    });

    return NextResponse.json({ id, ok: true });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update subscription." }, { status: 500 });
  }
}
