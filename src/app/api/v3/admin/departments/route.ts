import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

export async function GET(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
      "hospital_manager",
    ]);
    const db = getAdminDb();
    const hospitalId = req.nextUrl.searchParams.get("hospitalId") || "ALL";

    const snap = await db.collection("hospital_departments").orderBy("createdAt", "desc").limit(200).get();
    let departments = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        hospitalId: data.hospitalId || "",
        hospitalName: data.hospitalName || "",
        name: data.name || "",
        slug: data.slug || d.id,
        headDoctorName: data.headDoctorName || "",
        services: Array.isArray(data.services) ? data.services : [],
        status: data.status || "draft",
        approvalStatus: data.approvalStatus || "pending",
        version: Number(data.version || 1),
        updatedBy: data.updatedBy || "",
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : null,
      };
    });

    if (ctx.role === "hospital_manager") {
      departments = departments.filter((d) => ctx.assignedHospitalIds.includes(d.hospitalId));
    } else if (hospitalId !== "ALL") {
      departments = departments.filter((d) => d.hospitalId === hospitalId);
    }

    return NextResponse.json({ departments });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load departments." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
      "hospital_manager",
    ]);
    const body = await req.json();
    const db = getAdminDb();

    const hospitalId = String(body.hospitalId || "").trim();
    const name = String(body.name || "").trim();
    if (!hospitalId || !name) {
      return NextResponse.json({ error: "hospitalId and department name are required." }, { status: 400 });
    }

    if (ctx.role === "hospital_manager" && !ctx.assignedHospitalIds.includes(hospitalId)) {
      return NextResponse.json(
        { error: "Forbidden: Hospital Manager can only add departments to assigned hospitals." },
        { status: 403 }
      );
    }

    const hospSnap = await db.collection("hospitals").doc(hospitalId).get();
    if (!hospSnap.exists) {
      return NextResponse.json({ error: "Parent hospital not found." }, { status: 404 });
    }
    const hosp = hospSnap.data() as any;

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const id = `dept-${slug || "unit"}-${Date.now().toString(36)}`;

    await db.collection("hospital_departments").doc(id).set({
      hospitalId,
      hospitalName: hosp.name || hospitalId,
      name,
      slug,
      headDoctorName: String(body.headDoctorName || "").trim(),
      services: Array.isArray(body.services) ? body.services : [],
      // Always enters as draft/pending; Super Admin / Platform Admin approves & publishes
      status: "draft",
      approvalStatus: "pending",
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
      action: "CREATE_HOSPITAL_DEPARTMENT",
      targetType: "hospital_departments",
      targetId: id,
      reason: `Created draft department ${name} under ${hosp.name}`,
      metadata: { hospitalId, slug },
    });

    return NextResponse.json({ id, status: "draft", approvalStatus: "pending" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create department." }, { status: 500 });
  }
}
