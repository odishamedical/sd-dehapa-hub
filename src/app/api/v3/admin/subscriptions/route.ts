import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";
import { SUBSCRIPTION_TIER_PRICING_INR, SubscriptionTier } from "@/lib/v3BatchFSchema";

export async function GET(req: NextRequest) {
  try {
    await verifyAdminRequest(req, ["super_admin", "platform_admin", "ads_manager"]);
    const db = getAdminDb();

    const snap = await db.collection("subscriptions").orderBy("createdAt", "desc").limit(150).get();
    const subscriptions = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        providerId: data.providerId || "",
        providerName: data.providerName || "",
        tier: data.tier || "free",
        monthlyFeeInr: Number(data.monthlyFeeInr || 0),
        startDate: data.startDate || "",
        endDate: data.endDate || "",
        status: data.status || "active",
        history: Array.isArray(data.history) ? data.history : [],
        updatedBy: data.updatedBy || "",
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : null,
      };
    });

    return NextResponse.json({ subscriptions });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load subscriptions." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const body = await req.json();
    const db = getAdminDb();

    const providerId = String(body.providerId || "").trim();
    const providerName = String(body.providerName || providerId).trim();
    const tier: SubscriptionTier = ["free", "growth", "enterprise"].includes(body.tier)
      ? body.tier
      : "growth";

    if (!providerId) {
      return NextResponse.json({ error: "providerId is required." }, { status: 400 });
    }

    const monthlyFeeInr = SUBSCRIPTION_TIER_PRICING_INR[tier];
    const startDate = String(body.startDate || new Date().toISOString().slice(0, 10));
    const endDate = String(body.endDate || "2027-12-31");
    const id = `sub-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();

    await db.collection("subscriptions").doc(id).set({
      providerId,
      providerName,
      tier,
      monthlyFeeInr,
      startDate,
      endDate,
      status: "active",
      history: [
        {
          action: "CREATED",
          actorEmail: ctx.email,
          note: `Started ${tier} plan (₹${monthlyFeeInr}/mo)`,
          at: nowIso,
        },
      ],
      createdBy: ctx.email,
      updatedBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_SUBSCRIPTION",
      targetType: "subscriptions",
      targetId: id,
      reason: `Created ${tier} subscription for ${providerName}`,
      metadata: { providerId, tier, monthlyFeeInr },
    });

    return NextResponse.json({ id, tier, monthlyFeeInr, status: "active" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create subscription." }, { status: 500 });
  }
}
