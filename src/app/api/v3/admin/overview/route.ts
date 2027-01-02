import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { AdminAuthError, getAdminDb, verifyAdminRequest, writeAuditEvent } from "@/lib/v3AdminServer";
import stagingSeed from "@/data/v3_staging_seed.json";

export async function GET(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req);
    const db = getAdminDb();

    const districtFilter = req.nextUrl.searchParams.get("district") || "ALL";

    const [dirSnap, claimsSnap, stagedSnap, emergSnap, auditSnap] = await Promise.all([
      db.collection("directory").get(),
      db.collection("profile_claims").get(),
      db.collection("stagedRecords").get(),
      db.collection("emergencies").get(),
      db.collection("auditEvents").orderBy("createdAt", "desc").limit(10).get(),
    ]);

    let providers = dirSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));

    // Scope District Managers strictly to their assigned districts
    if (ctx.role === "district_manager") {
      providers = providers.filter((p) => ctx.assignedDistricts.includes(p.district));
    } else if (districtFilter !== "ALL") {
      providers = providers.filter(
        (p) => (p.district || "").toLowerCase() === districtFilter.toLowerCase()
      );
    }

    const totalProviders = providers.length;
    const verifiedProviders = providers.filter(
      (p) => Boolean(p.verifiedByDoctor) || Boolean(p.verified)
    ).length;
    const unclaimedProviders = providers.filter((p) => !p.isClaimed).length;

    const pendingClaims = claimsSnap.docs.filter(
      (d) => ((d.data() as any).status || "pending") === "pending"
    ).length;
    const pendingImports = stagedSnap.docs.filter(
      (d) => ((d.data() as any).status || "pending") === "pending"
    ).length;
    const emergencyCount = emergSnap.size;

    // District coverage aggregation
    const districtMap = new Map<string, { district: string; total: number; verified: number }>();
    for (const p of providers) {
      const dist = p.district || "Unspecified";
      const cur = districtMap.get(dist) || { district: dist, total: 0, verified: 0 };
      cur.total += 1;
      if (p.verifiedByDoctor || p.verified) cur.verified += 1;
      districtMap.set(dist, cur);
    }

    const recentAudit = auditSnap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        actorEmail: data.actorEmail || "",
        actorRole: data.actorRole || "",
        action: data.action || "",
        targetType: data.targetType || "",
        targetId: data.targetId || "",
        reason: data.reason || "",
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      };
    });

    return NextResponse.json({
      projectId: ctx.projectId,
      role: ctx.role,
      kpis: {
        totalProviders,
        verifiedProviders,
        unclaimedProviders,
        pendingClaims,
        pendingImports,
        emergencyCount,
      },
      districtCoverage: Array.from(districtMap.values()).sort((a, b) => b.total - a.total),
      priorityQueue: [
        {
          id: "queue-claims",
          title: "Pending Claim Reviews",
          count: pendingClaims,
          severity: pendingClaims > 0 ? "high" : "ok",
          targetModule: "claims",
          note: "Ownership & credential verification (Batch C)",
        },
        {
          id: "queue-imports",
          title: "Staged Import Reviews",
          count: pendingImports,
          severity: pendingImports > 0 ? "medium" : "ok",
          targetModule: "imports",
          note: "Google Places & open-source staging queue (Batch C)",
        },
        {
          id: "queue-unverified",
          title: "Unverified Directory Records",
          count: unclaimedProviders,
          severity: "info",
          targetModule: "providers",
          note: "Marked Red UNVERIFIED on public V3 pages",
        },
      ],
      recentAudit,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load staging overview." }, { status: 500 });
  }
}

// Super Admin only: Seed synthetic staging records (no real patient/provider data)
export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin"]);
    const db = getAdminDb();

    const batch = db.batch();
    for (const item of stagingSeed.providers) {
      const ref = db.collection("directory").doc(item.id);
      batch.set(
        ref,
        {
          ...item,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }
    await batch.commit();

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "SEED_SYNTHETIC_STAGING_DATA",
      targetType: "directory",
      targetId: `batch-${stagingSeed.providers.length}`,
      reason: "Batch A synthetic staging verification",
      metadata: { count: stagingSeed.providers.length, projectId: ctx.projectId },
    });

    return NextResponse.json({
      ok: true,
      seeded: stagingSeed.providers.length,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to seed synthetic data." }, { status: 500 });
  }
}
