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
    ]);
    const db = getAdminDb();

    const district = req.nextUrl.searchParams.get("district") || "ALL";
    const serviceType = req.nextUrl.searchParams.get("serviceType") || "ALL";

    const snap = await db.collection("emergencies").orderBy("createdAt", "desc").limit(150).get();
    let listings = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        name: data.name || "",
        serviceType: data.serviceType || "ambulance",
        district: data.district || "",
        city: data.city || "",
        serviceAreas: data.serviceAreas || "",
        phone: data.phone || "",
        altPhone: data.altPhone || "",
        contactVerifiedDate: data.contactVerifiedDate || "",
        status: data.status || "active",
        showOnHomepage: Boolean(data.showOnHomepage),
        availabilityNote:
          data.availabilityNote ||
          "Contact directly by phone — real-time availability not claimed",
        updatedBy: data.updatedBy || "",
        updatedAt: serializeTs(data.updatedAt),
      };
    });

    if (ctx.role === "district_manager") {
      listings = listings.filter((l) => ctx.assignedDistricts.includes(l.district));
    } else if (district !== "ALL") {
      listings = listings.filter((l) => l.district.toLowerCase() === district.toLowerCase());
    }

    if (serviceType !== "ALL") {
      listings = listings.filter((l) => l.serviceType === serviceType);
    }

    return NextResponse.json({ listings });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load emergency listings." }, { status: 500 });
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
    const phone = String(body.phone || "").trim();

    if (!name || !district || !phone) {
      return NextResponse.json(
        { error: "Name, district, and phone are required for emergency listings." },
        { status: 400 }
      );
    }

    if (ctx.role === "district_manager" && !ctx.assignedDistricts.includes(district)) {
      return NextResponse.json(
        {
          error: `Forbidden: District Manager can only manage emergency listings in [${ctx.assignedDistricts.join(", ")}].`,
        },
        { status: 403 }
      );
    }

    const id = `emg-${Date.now().toString(36)}`;
    const payload = {
      name,
      serviceType: ["ambulance", "blood_bank", "emergency_contact"].includes(body.serviceType)
        ? body.serviceType
        : "ambulance",
      district,
      city: String(body.city || district).trim(),
      serviceAreas: String(body.serviceAreas || district).trim(),
      phone,
      altPhone: String(body.altPhone || "").trim(),
      contactVerifiedDate: String(
        body.contactVerifiedDate || new Date().toISOString().slice(0, 10)
      ),
      status: body.status === "inactive" ? "inactive" : "active",
      showOnHomepage: Boolean(body.showOnHomepage),
      availabilityNote: "Contact directly by phone — real-time availability not claimed",
      createdBy: ctx.email,
      updatedBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    await db.collection("emergencies").doc(id).set(payload);
    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_EMERGENCY_LISTING",
      targetType: "emergencies",
      targetId: id,
      reason: `Created ${payload.serviceType} listing: ${name} (${district})`,
      metadata: { district, serviceType: payload.serviceType, showOnHomepage: payload.showOnHomepage },
    });

    return NextResponse.json({ id, status: payload.status }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create emergency listing." }, { status: 500 });
  }
}
