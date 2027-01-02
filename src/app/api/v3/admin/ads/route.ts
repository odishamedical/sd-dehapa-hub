import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

function serializeTs(val: any): string | null {
  if (!val) return null;
  if (typeof val?.toDate === "function") return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return null;
}

export async function GET(req: NextRequest) {
  try {
    await verifyAdminRequest(req, ["super_admin", "platform_admin", "ads_manager"]);
    const db = getAdminDb();
    const status = req.nextUrl.searchParams.get("status") || "ALL";

    const snap = await db.collection("ad_campaigns").orderBy("createdAt", "desc").limit(100).get();
    let campaigns = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        title: data.title || "",
        campaignType: data.campaignType || "banner",
        placementSlot: data.placementSlot || "home_top",
        sponsorName: data.sponsorName || "",
        sponsorId: data.sponsorId || "",
        providerId: data.providerId || "",
        adSenseUnitId: data.adSenseUnitId || "",
        targetUrl: data.targetUrl || "",
        startDate: data.startDate || "",
        endDate: data.endDate || "",
        status: data.status || "paused",
        impressions: Number(data.impressions || 0),
        clicks: Number(data.clicks || 0),
        updatedBy: data.updatedBy || "",
        updatedAt: serializeTs(data.updatedAt),
      };
    });

    if (status !== "ALL") {
      campaigns = campaigns.filter((c) => c.status === status);
    }

    return NextResponse.json({ campaigns, livePaymentsEnabled: false });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load ad campaigns." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "ads_manager",
    ]);
    const body = await req.json();
    const db = getAdminDb();

    const title = String(body.title || "").trim();
    const sponsorName = String(body.sponsorName || "").trim();
    const sponsorId = String(body.sponsorId || `SPN-${Date.now().toString(36).toUpperCase()}`).trim();

    if (!title || !sponsorName) {
      return NextResponse.json(
        { error: "Campaign title and sponsorName are required." },
        { status: 400 }
      );
    }

    const id = `ad-${Date.now().toString(36)}`;
    const payload = {
      title,
      campaignType: ["banner", "adsense_slot", "featured_provider"].includes(body.campaignType)
        ? body.campaignType
        : "banner",
      placementSlot: ["home_top", "home_mid", "directory_sidebar", "profile_footer"].includes(
        body.placementSlot
      )
        ? body.placementSlot
        : "home_top",
      sponsorName,
      sponsorId,
      providerId: String(body.providerId || "").trim(),
      adSenseUnitId: String(body.adSenseUnitId || "").trim(),
      targetUrl: String(body.targetUrl || "").trim(),
      startDate: String(body.startDate || new Date().toISOString().slice(0, 10)),
      endDate: String(body.endDate || "2027-12-31"),
      status: ["active", "paused", "scheduled"].includes(body.status) ? body.status : "paused",
      impressions: 0,
      clicks: 0,
      livePaymentsEnabled: false,
      createdBy: ctx.email,
      updatedBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    await db.collection("ad_campaigns").doc(id).set(payload);
    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_AD_CAMPAIGN",
      targetType: "ad_campaigns",
      targetId: id,
      reason: `Created ${payload.campaignType} campaign: ${title}`,
      metadata: { sponsorId, placementSlot: payload.placementSlot, status: payload.status },
    });

    return NextResponse.json({ id, status: payload.status }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create ad campaign." }, { status: 500 });
  }
}
