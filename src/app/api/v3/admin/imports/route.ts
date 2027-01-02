import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  isSyntheticSeedingAllowed,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";
import { V3_PROVIDER_CATEGORIES } from "@/lib/v3ProviderSchema";
import {
  detectProviderDuplicate,
  normalizePhone,
  normalizeText,
} from "@/lib/v3BatchCSchema";

const VALID_CATEGORIES = new Set<string>(V3_PROVIDER_CATEGORIES);

const SYNTHETIC_IMPORT_SAMPLE = [
  {
    sourceId: "syn-gp-sbp-101",
    name: "Dr. Test Aarav Sen",
    category: "Doctor",
    subCategory: "Cardiology",
    country: "India",
    state: "Odisha",
    district: "Sambalpur",
    city: "Sambalpur",
    locality: "Budharaja",
    pin: "768004",
    address: "Plot 14, Budharaja Main Road, Sambalpur",
    phone: "+91 90000 11101",
    email: "aarav.sen.syn@dehapa-test.local",
    registrationNumber: "OMR-SYN-1001",
  },
  {
    sourceId: "syn-gp-sbp-102",
    name: "Mahanadi Diagnostic & Imaging Center (Synthetic)",
    category: "Diagnostic Center",
    subCategory: "MRI, CT & Pathology",
    country: "India",
    state: "Odisha",
    district: "Sambalpur",
    city: "Sambalpur",
    locality: "Ainthapali",
    pin: "768004",
    address: "NH-6 Square, Ainthapali, Sambalpur",
    phone: "+91 90000 22202",
    email: "mahanadi.diag.syn@dehapa-test.local",
    registrationNumber: "CEA-SYN-2042",
  },
  {
    sourceId: "syn-gp-bgh-103",
    name: "Bargarh Janseva Pharmacy (Synthetic)",
    category: "Pharmacy",
    subCategory: "24x7 Retail & Surgical",
    country: "India",
    state: "Odisha",
    district: "Bargarh",
    city: "Bargarh",
    locality: "Hospital Chowk",
    pin: "768028",
    address: "Opposite District HQ Hospital, Bargarh",
    phone: "+91 90000 33303",
    email: "janseva.rx.syn@dehapa-test.local",
    registrationNumber: "DL-SYN-8821",
  },
  {
    sourceId: "syn-gp-ctc-104",
    name: "Kalinga Blood & Component Bank (Synthetic)",
    category: "Blood Bank",
    subCategory: "Whole Blood & Platelets",
    country: "India",
    state: "Odisha",
    district: "Cuttack",
    city: "Cuttack",
    locality: "Mangalabag",
    pin: "753001",
    address: "Medical College Road, Mangalabag, Cuttack",
    phone: "+91 90000 44404",
    email: "kalinga.bb.syn@dehapa-test.local",
    registrationNumber: "SBTC-SYN-519",
  },
];

function serializeTs(val: any): string | null {
  if (!val) return null;
  if (typeof val?.toDate === "function") return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
    ]);
    const db = getAdminDb();

    const batchId = req.nextUrl.searchParams.get("batchId") || "ALL";
    const status = req.nextUrl.searchParams.get("status") || "ALL";
    const district = req.nextUrl.searchParams.get("district") || "ALL";
    const duplicatesOnly = req.nextUrl.searchParams.get("duplicatesOnly") === "1";
    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

    const [batchesSnap, recordsSnap] = await Promise.all([
      db.collection("importBatches").orderBy("createdAt", "desc").limit(50).get(),
      db.collection("stagedRecords").orderBy("createdAt", "desc").limit(250).get(),
    ]);

    let batches = batchesSnap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        sourceName: data.sourceName || "Synthetic Staging Batch",
        sourceType: data.sourceType || "synthetic_staging",
        districtScope: data.districtScope || "ALL",
        totalRecords: data.totalRecords || 0,
        pendingCount: data.pendingCount || 0,
        approvedCount: data.approvedCount || 0,
        rejectedCount: data.rejectedCount || 0,
        skippedCount: data.skippedCount || 0,
        duplicateCount: data.duplicateCount || 0,
        createdBy: data.createdBy || "",
        createdAt: serializeTs(data.createdAt),
      };
    });

    let records = recordsSnap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        batchId: data.batchId || "",
        sourceId: data.sourceId || "",
        sourceType: data.sourceType || "synthetic_staging",
        name: data.name || "",
        category: data.category || "Doctor",
        subCategory: data.subCategory || "",
        country: data.country || "India",
        state: data.state || "Odisha",
        district: data.district || "",
        city: data.city || "",
        locality: data.locality || "",
        pin: data.pin || "",
        address: data.address || "",
        phone: data.phone || "",
        email: data.email || "",
        registrationNumber: data.registrationNumber || "",
        status: data.status || "pending",
        duplicateMatch: data.duplicateMatch || null,
        createdProviderId: data.createdProviderId || null,
        reviewedBy: data.reviewedBy || null,
        reviewedAt: serializeTs(data.reviewedAt),
        reviewNote: data.reviewNote || null,
        createdAt: serializeTs(data.createdAt),
      };
    });

    if (ctx.role === "district_manager") {
      records = records.filter((r) => ctx.assignedDistricts.includes(r.district));
      batches = batches.filter(
        (b) => b.districtScope === "ALL" || ctx.assignedDistricts.includes(b.districtScope)
      );
    } else if (district !== "ALL") {
      records = records.filter((r) => r.district.toLowerCase() === district.toLowerCase());
    }

    if (batchId !== "ALL") {
      records = records.filter((r) => r.batchId === batchId);
    }
    if (status !== "ALL") {
      records = records.filter((r) => r.status === status);
    }
    if (duplicatesOnly) {
      records = records.filter((r) => Boolean(r.duplicateMatch));
    }
    if (q) {
      records = records.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.city.toLowerCase().includes(q) ||
          r.district.toLowerCase().includes(q) ||
          r.phone.toLowerCase().includes(q) ||
          r.sourceId.toLowerCase().includes(q)
      );
    }

    // Attach Existing Provider Snapshot for any duplicate matches so reviewers can compare Existing vs Incoming
    const dupProviderIds = Array.from(
      new Set(
        records
          .map((r) => r.duplicateMatch?.matchedProviderId)
          .filter((id): id is string => Boolean(id))
      )
    );
    const snapshotMap = new Map<string, any>();
    await Promise.all(
      dupProviderIds.map(async (pid) => {
        const snap = await db.collection("directory").doc(pid).get();
        if (snap.exists) {
          const p = snap.data() as any;
          snapshotMap.set(pid, {
            id: pid,
            name: p.name || "",
            category: p.category || "",
            subCategory: p.subCategory || p.primarySpecialty || "",
            district: p.district || "",
            city: p.city || "",
            locality: p.locality || "",
            pin: p.pin || "",
            address: p.address || "",
            phone: p.phone || "",
            email: p.email || "",
            claimStatus: p.claimStatus || (p.isClaimed ? "claimed" : "unclaimed"),
            credentialStatus:
              p.credentialStatus || (p.verifiedByDoctor || p.verified ? "verified" : "unverified"),
            publicationStatus: p.publicationStatus || "published",
          });
        }
      })
    );

    const enrichedRecords = records.map((r) => ({
      ...r,
      matchedProviderSnapshot: r.duplicateMatch?.matchedProviderId
        ? snapshotMap.get(r.duplicateMatch.matchedProviderId) || null
        : null,
    }));

    return NextResponse.json({ batches, records: enrichedRecords });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load import staging queue." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
    ]);
    const body = await req.json();
    const useSyntheticSample = Boolean(body.seedSynthetic);
    const requestedSourceType = String(body.sourceType || "").trim().toLowerCase();

    if ((useSyntheticSample || requestedSourceType === "synthetic_staging") && !isSyntheticSeedingAllowed(ctx.projectId)) {
      return NextResponse.json(
        { error: "Synthetic import seeding is strictly disabled in production." },
        { status: 403 }
      );
    }

    const db = getAdminDb();
    const sourceName = String(
      body.sourceName ||
        (useSyntheticSample ? "Synthetic Odisha Multi-District Batch" : "Custom Provider Upload")
    ).trim();
    const sourceType = String(body.sourceType || "manual_upload").trim();

    let rawRows: any[] = useSyntheticSample
      ? SYNTHETIC_IMPORT_SAMPLE
      : Array.isArray(body.records)
      ? body.records
      : [];

    if (ctx.role === "district_manager" && useSyntheticSample) {
      rawRows = rawRows.filter((r) => ctx.assignedDistricts.includes(r.district));
    }

    if (rawRows.length === 0) {
      return NextResponse.json(
        { error: "No valid records supplied for import staging." },
        { status: 400 }
      );
    }

    // Validate District Manager geographic scope before staging any row
    for (const row of rawRows) {
      const dist = String(row.district || "").trim();
      const name = String(row.name || "").trim();
      if (!name || !dist) {
        return NextResponse.json(
          { error: "Every staged record must include name and district." },
          { status: 400 }
        );
      }
      if (ctx.role === "district_manager" && !ctx.assignedDistricts.includes(dist)) {
        return NextResponse.json(
          {
            error: `Forbidden: District Manager can only stage imports in [${ctx.assignedDistricts.join(", ")}].`,
          },
          { status: 403 }
        );
      }
    }

    // Load existing directory docs for server-side duplicate detection
    const dirSnap = await db.collection("directory").get();
    const existingProviders = dirSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));

    const batchId = `batch-${Date.now().toString(36)}`;
    let duplicateCount = 0;
    const createdIds: string[] = [];

    const writeBatch = db.batch();
    const batchRef = db.collection("importBatches").doc(batchId);

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      const category = VALID_CATEGORIES.has(String(row.category || ""))
        ? String(row.category)
        : "Doctor";
      const duplicateMatch = detectProviderDuplicate(
        {
          sourceId: row.sourceId,
          phone: row.phone,
          name: row.name,
          district: row.district,
          city: row.city,
        },
        existingProviders
      );
      if (duplicateMatch) duplicateCount += 1;

      const recId = `stg-imp-${Date.now().toString(36)}-${i}`;
      createdIds.push(recId);
      const recRef = db.collection("stagedRecords").doc(recId);
      writeBatch.set(recRef, {
        batchId,
        sourceId: String(row.sourceId || recId).trim(),
        sourceType,
        name: String(row.name || "").trim(),
        category,
        subCategory: String(row.subCategory || "").trim(),
        country: String(row.country || "India").trim(),
        state: String(row.state || "Odisha").trim(),
        district: String(row.district || "").trim(),
        city: String(row.city || "").trim(),
        locality: String(row.locality || "").trim(),
        pin: String(row.pin || "").trim(),
        address: String(row.address || "").trim(),
        phone: String(row.phone || "").trim(),
        email: String(row.email || "").trim(),
        registrationNumber: String(row.registrationNumber || "").trim(),
        normalizedName: normalizeText(row.name),
        normalizedPhone: normalizePhone(row.phone),
        duplicateMatch,
        status: "pending",
        createdProviderId: null,
        reviewedBy: null,
        reviewedAt: null,
        reviewNote: null,
        createdBy: ctx.email,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    writeBatch.set(batchRef, {
      sourceName,
      sourceType,
      districtScope:
        ctx.role === "district_manager" ? ctx.assignedDistricts.join(", ") : "ALL",
      totalRecords: rawRows.length,
      pendingCount: rawRows.length,
      approvedCount: 0,
      rejectedCount: 0,
      skippedCount: 0,
      duplicateCount,
      createdBy: ctx.email,
      createdByUid: ctx.uid,
      createdAt: FieldValue.serverTimestamp(),
    });

    await writeBatch.commit();

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_IMPORT_BATCH",
      targetType: "importBatches",
      targetId: batchId,
      reason: `Staged ${rawRows.length} synthetic/external records (${duplicateCount} potential duplicates flagged)`,
      metadata: {
        batchId,
        totalRecords: rawRows.length,
        duplicateCount,
        sourceType,
      },
    });

    return NextResponse.json(
      {
        batchId,
        totalRecords: rawRows.length,
        duplicateCount,
        createdIds,
      },
      { status: 201 }
    );
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to stage import batch." }, { status: 500 });
  }
}
