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
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
      "hospital_manager",
    ]);
    const db = getAdminDb();
    const district = req.nextUrl.searchParams.get("district") || "ALL";

    const snap = await db.collection("hospitals").orderBy("createdAt", "desc").limit(100).get();
    let hospitals = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        name: data.name || "",
        slug: data.slug || d.id,
        district: data.district || "",
        city: data.city || "",
        serviceAreas: data.serviceAreas || "",
        contactPhone: data.contactPhone || "",
        contactEmail: data.contactEmail || "",
        facilities: Array.isArray(data.facilities) ? data.facilities : [],
        branches: Array.isArray(data.branches) ? data.branches : [],
        publicationStatus: data.publicationStatus || "draft",
        verificationStatus: data.verificationStatus || "unverified",
        version: Number(data.version || 1),
        updatedBy: data.updatedBy || "",
        updatedAt: serializeTs(data.updatedAt),
      };
    });

    if (ctx.role === "hospital_manager") {
      hospitals = hospitals.filter((h) => ctx.assignedHospitalIds.includes(h.id));
    } else if (ctx.role === "district_manager") {
      hospitals = hospitals.filter((h) => ctx.assignedDistricts.includes(h.district));
    } else if (district !== "ALL") {
      hospitals = hospitals.filter((h) => h.district.toLowerCase() === district.toLowerCase());
    }

    return NextResponse.json({ hospitals });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load hospitals." }, { status: 500 });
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
    const db = getAdminDb();

    const name = String(body.name || "").trim();
    const district = String(body.district || "").trim();
    const city = String(body.city || district).trim();

    if (!name || !district) {
      return NextResponse.json({ error: "Hospital name and district are required." }, { status: 400 });
    }
    if (ctx.role === "district_manager" && !ctx.assignedDistricts.includes(district)) {
      return NextResponse.json(
        { error: `Forbidden: District Manager can only create hospitals in [${ctx.assignedDistricts.join(", ")}].` },
        { status: 403 }
      );
    }

    const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    const id = `hosp-${slugBase || "inst"}-${Date.now().toString(36)}`;
    const isTopAdmin = ["super_admin", "platform_admin"].includes(ctx.role);
    const publicationStatus = isTopAdmin && body.publicationStatus === "published" ? "published" : "draft";

    await db.collection("hospitals").doc(id).set({
      name,
      slug: slugBase || id,
      district,
      city,
      serviceAreas: String(body.serviceAreas || city).trim(),
      contactPhone: String(body.contactPhone || "").trim(),
      contactEmail: String(body.contactEmail || "").trim(),
      facilities: Array.isArray(body.facilities) ? body.facilities : ["24x7 Emergency", "OPD", "Pharmacy"],
      branches: Array.isArray(body.branches) ? body.branches : [],
      publicationStatus,
      verificationStatus: "unverified",
      version: 1,
      createdBy: ctx.email,
      updatedBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_HOSPITAL",
      targetType: "hospitals",
      targetId: id,
      reason: `Created hospital ${name} (${district})`,
      metadata: { district, publicationStatus },
    });

    return NextResponse.json({ id, publicationStatus }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create hospital." }, { status: 500 });
  }
}
