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

    const snap = await db.collection("opd_schedules").orderBy("createdAt", "desc").limit(200).get();
    let schedules = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        doctorProviderId: data.doctorProviderId || "",
        doctorName: data.doctorName || "",
        hospitalId: data.hospitalId || "",
        hospitalName: data.hospitalName || "",
        departmentId: data.departmentId || "",
        departmentName: data.departmentName || "",
        days: Array.isArray(data.days) ? data.days : [],
        startTime: data.startTime || "",
        endTime: data.endTime || "",
        roomNo: data.roomNo || "",
        status: data.status || "draft",
        history: Array.isArray(data.history) ? data.history : [],
        approvedBy: data.approvedBy || null,
        approvedAt: data.approvedAt?.toDate ? data.approvedAt.toDate().toISOString() : null,
      };
    });

    if (ctx.role === "hospital_manager") {
      schedules = schedules.filter((s) => ctx.assignedHospitalIds.includes(s.hospitalId));
    }

    return NextResponse.json({ schedules });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load OPD schedules." }, { status: 500 });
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
    const days = Array.isArray(body.days) ? body.days : ["Mon", "Wed", "Fri"];
    const startTime = String(body.startTime || "09:00").trim();
    const endTime = String(body.endTime || "13:00").trim();

    if (!doctorProviderId || !hospitalId) {
      return NextResponse.json({ error: "doctorProviderId and hospitalId are required." }, { status: 400 });
    }
    if (ctx.role === "hospital_manager" && !ctx.assignedHospitalIds.includes(hospitalId)) {
      return NextResponse.json(
        { error: "Forbidden: Hospital Manager can only create OPD schedules for assigned hospitals." },
        { status: 403 }
      );
    }

    const [docSnap, hospSnap, deptSnap] = await Promise.all([
      db.collection("directory").doc(doctorProviderId).get(),
      db.collection("hospitals").doc(hospitalId).get(),
      departmentId ? db.collection("hospital_departments").doc(departmentId).get() : Promise.resolve(null),
    ]);

    const doctorName = docSnap.exists ? (docSnap.data() as any).name || doctorProviderId : doctorProviderId;
    const hospitalName = hospSnap.exists ? (hospSnap.data() as any).name || hospitalId : hospitalId;
    const departmentName = deptSnap && deptSnap.exists ? (deptSnap.data() as any).name || "" : "";

    const id = `opd-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();

    await db.collection("opd_schedules").doc(id).set({
      doctorProviderId,
      doctorName,
      hospitalId,
      hospitalName,
      departmentId,
      departmentName,
      days,
      startTime,
      endTime,
      roomNo: String(body.roomNo || "OPD-1").trim(),
      status: "draft",
      history: [{ action: "CREATED_DRAFT", actorEmail: ctx.email, note: `${days.join(",")} ${startTime}-${endTime}`, at: nowIso }],
      createdBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_OPD_SCHEDULE",
      targetType: "opd_schedules",
      targetId: id,
      reason: `Created draft OPD schedule for ${doctorName} at ${hospitalName}`,
      metadata: { doctorProviderId, hospitalId, days, startTime, endTime },
    });

    return NextResponse.json({ id, status: "draft" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create OPD schedule." }, { status: 500 });
  }
}
