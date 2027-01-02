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

    const snap = await db.collection("doctor_affiliations").orderBy("createdAt", "desc").limit(200).get();
    let affiliations = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        doctorProviderId: data.doctorProviderId || "",
        doctorName: data.doctorName || "",
        hospitalId: data.hospitalId || "",
        hospitalName: data.hospitalName || "",
        departmentId: data.departmentId || "",
        departmentName: data.departmentName || "",
        roleTitle: data.roleTitle || "Consultant",
        status: data.status || "pending",
        history: Array.isArray(data.history) ? data.history : [],
        reviewedBy: data.reviewedBy || null,
        reviewedAt: data.reviewedAt?.toDate ? data.reviewedAt.toDate().toISOString() : null,
      };
    });

    if (ctx.role === "hospital_manager") {
      affiliations = affiliations.filter((a) => ctx.assignedHospitalIds.includes(a.hospitalId));
    }

    return NextResponse.json({ affiliations });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load doctor affiliations." }, { status: 500 });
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

    const doctorProviderId = String(body.doctorProviderId || "").trim();
    const hospitalId = String(body.hospitalId || "").trim();
    const departmentId = String(body.departmentId || "").trim();
    const roleTitle = String(body.roleTitle || "Visiting Consultant").trim();

    if (!doctorProviderId || !hospitalId) {
      return NextResponse.json({ error: "doctorProviderId and hospitalId are required." }, { status: 400 });
    }
    if (ctx.role === "hospital_manager" && !ctx.assignedHospitalIds.includes(hospitalId)) {
      return NextResponse.json(
        { error: "Forbidden: Hospital Manager can only request affiliations for assigned hospitals." },
        { status: 403 }
      );
    }

    const [docSnap, hospSnap, deptSnap] = await Promise.all([
      db.collection("directory").doc(doctorProviderId).get(),
      db.collection("hospitals").doc(hospitalId).get(),
      departmentId ? db.collection("hospital_departments").doc(departmentId).get() : Promise.resolve(null),
    ]);

    if (!docSnap.exists || !hospSnap.exists) {
      return NextResponse.json({ error: "Doctor or Hospital not found." }, { status: 404 });
    }

    const doctorName = (docSnap.data() as any).name || doctorProviderId;
    const hospitalName = (hospSnap.data() as any).name || hospitalId;
    const departmentName = deptSnap && deptSnap.exists ? (deptSnap.data() as any).name || "" : "";

    const id = `aff-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();

    await db.collection("doctor_affiliations").doc(id).set({
      doctorProviderId,
      doctorName,
      hospitalId,
      hospitalName,
      departmentId,
      departmentName,
      roleTitle,
      status: "pending",
      history: [{ action: "REQUESTED", actorEmail: ctx.email, note: `Affiliation requested at ${hospitalName}`, at: nowIso }],
      createdBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "REQUEST_DOCTOR_AFFILIATION",
      targetType: "doctor_affiliations",
      targetId: id,
      reason: `Affiliation requested: ${doctorName} -> ${hospitalName}`,
      metadata: { doctorProviderId, hospitalId, departmentId },
    });

    return NextResponse.json({ id, status: "pending" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to request affiliation." }, { status: 500 });
  }
}
