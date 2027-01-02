import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";
import {
  V3_PROVIDER_CATEGORIES,
  normalizeProviderDoc,
} from "@/lib/v3ProviderSchema";

const VALID_CATEGORIES = new Set<string>(V3_PROVIDER_CATEGORIES);

export async function GET(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
      "verification_officer",
    ]);
    const db = getAdminDb();

    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
    const category = req.nextUrl.searchParams.get("category") || "ALL";
    const district = req.nextUrl.searchParams.get("district") || "ALL";
    const publicationStatus = req.nextUrl.searchParams.get("publicationStatus") || "ALL";
    const credentialStatus = req.nextUrl.searchParams.get("credentialStatus") || "ALL";
    const includeDeleted =
      req.nextUrl.searchParams.get("includeDeleted") === "1" &&
      ["super_admin", "platform_admin"].includes(ctx.role);

    const snap = await db.collection("directory").get();
    let items = snap.docs.map((d) => normalizeProviderDoc(d.id, d.data() as any));

    if (!includeDeleted) {
      items = items.filter((p) => !p.isDeleted);
    }

    // District Manager scoping: strictly assigned districts only
    if (ctx.role === "district_manager") {
      items = items.filter((p) => ctx.assignedDistricts.includes(p.district));
    } else if (district !== "ALL") {
      items = items.filter((p) => p.district.toLowerCase() === district.toLowerCase());
    }

    if (category !== "ALL") {
      items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (publicationStatus !== "ALL") {
      items = items.filter((p) => p.publicationStatus === publicationStatus);
    }
    if (credentialStatus !== "ALL") {
      items = items.filter((p) => p.credentialStatus === credentialStatus);
    }
    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subCategory.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.phone.toLowerCase().includes(q)
      );
    }

    items.sort((a, b) => a.name.localeCompare(b.name));
    return NextResponse.json({ providers: items, total: items.length });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load providers." }, { status: 500 });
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

    const name = String(body.name || "").trim();
    const category = String(body.category || "Doctor").trim();
    const district = String(body.district || "").trim();
    const city = String(body.city || "").trim();
    const state = String(body.state || "Odisha").trim();
    const country = String(body.country || "India").trim();

    if (!name || !district || !city) {
      return NextResponse.json(
        { error: "Provider name, district, and city are required." },
        { status: 400 }
      );
    }
    if (!VALID_CATEGORIES.has(category)) {
      return NextResponse.json({ error: `Unsupported category: ${category}` }, { status: 400 });
    }

    // District Manager geographic restriction
    if (ctx.role === "district_manager" && !ctx.assignedDistricts.includes(district)) {
      return NextResponse.json(
        { error: `Forbidden: District Manager can only create providers in [${ctx.assignedDistricts.join(", ")}].` },
        { status: 403 }
      );
    }

    const requestedCred = String(body.credentialStatus || "unverified");
    // Verification-status protection: district managers cannot grant verified credentials
    if (ctx.role === "district_manager" && requestedCred === "verified") {
      return NextResponse.json(
        { error: "Forbidden: District Managers cannot grant verified credential status." },
        { status: 403 }
      );
    }

    const publicationStatus = ["draft", "published", "archived"].includes(body.publicationStatus)
      ? body.publicationStatus
      : "draft";
    const claimStatus = ["unclaimed", "pending", "claimed"].includes(body.claimStatus)
      ? body.claimStatus
      : "unclaimed";
    const credentialStatus = ["unverified", "pending_review", "verified", "suspended"].includes(
      requestedCred
    )
      ? requestedCred
      : "unverified";

    const db = getAdminDb();
    const slugBase = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
    const id = `stg-${slugBase || "provider"}-${Date.now().toString(36)}`;

    const docPayload = {
      id,
      name,
      category,
      subCategory: String(body.subCategory || "").trim(),
      primarySpecialty: String(body.subCategory || "").trim(),
      country,
      state,
      district,
      city,
      locality: String(body.locality || "").trim(),
      pin: String(body.pin || "").trim(),
      address: String(body.address || "").trim(),
      phone: String(body.phone || "").trim(),
      email: String(body.email || "").trim(),
      website: String(body.website || "").trim(),
      opdTimings: String(body.opdTimings || "").trim(),
      registrationNumber: String(body.registrationNumber || "").trim(),
      publicationStatus,
      claimStatus,
      credentialStatus,
      isClaimed: claimStatus === "claimed",
      verifiedByDoctor: credentialStatus === "verified",
      verified: credentialStatus === "verified",
      ownerUid: String(body.ownerUid || "").trim(),
      source: "v3_admin_manual",
      version: 1,
      isDeleted: false,
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
    };

    await db.collection("directory").doc(id).set(docPayload);

    await db
      .collection("directory")
      .doc(id)
      .collection("history")
      .add({
        version: 1,
        action: "CREATE_PROVIDER",
        actorEmail: ctx.email,
        actorRole: ctx.role,
        snapshot: { name, category, district, city, publicationStatus, claimStatus, credentialStatus },
        createdAt: FieldValue.serverTimestamp(),
      });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_PROVIDER",
      targetType: "directory",
      targetId: id,
      reason: String(body.reason || "Created provider via V3 Admin Directory"),
      metadata: { name, category, district, publicationStatus, credentialStatus },
    });

    return NextResponse.json({ ok: true, id, provider: normalizeProviderDoc(id, docPayload) }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create provider." }, { status: 500 });
  }
}
