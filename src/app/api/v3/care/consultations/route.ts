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
    await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "hospital_manager",
      "clinician",
    ]);
    const db = getAdminDb();

    const snap = await db
      .collection("consultation_requests")
      .orderBy("createdAt", "desc")
      .limit(150)
      .get();

    const consultations = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        patientUid: data.patientUid || "",
        patientName: data.patientName || "",
        consultationType: data.consultationType || "online",
        doctorProviderId: data.doctorProviderId || "",
        doctorName: data.doctorName || "",
        status: data.status || "requested",
        teleconsultSession: data.teleconsultSession || null,
      };
    });

    return NextResponse.json({ consultations, liveConsultationsEnabled: false });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load consultations." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin", "hospital_manager"]);
    const body = await req.json();
    const db = getAdminDb();

    const patientUid = String(body.patientUid || "syn-patient-001").trim();
    const patientName = String(body.patientName || "Synthetic Patient").trim();
    const consultationType = body.consultationType === "offline" ? "offline" : "online";
    const doctorProviderId = String(body.doctorProviderId || "stg-doc-001").trim();
    const doctorName = String(body.doctorName || "Dr. Test Aarav Sen").trim();

    const id = `cons-${Date.now().toString(36)}`;
    const teleconsultSession =
      consultationType === "online"
        ? {
            sessionCode: `STG-VID-${Date.now().toString(36).toUpperCase()}`,
            scheduledAt: String(body.scheduledAt || new Date().toISOString()),
            techStatus: "staging_simulated",
            liveVideoEnabled: false,
          }
        : null;

    await db.collection("consultation_requests").doc(id).set({
      patientUid,
      patientName,
      consultationType,
      doctorProviderId,
      doctorName,
      status: "scheduled",
      teleconsultSession,
      liveConsultationsEnabled: false,
      createdBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_CONSULTATION_REQUEST",
      targetType: "consultation_requests",
      targetId: id,
      reason: `Queued ${consultationType} consultation for ${patientName}`,
      metadata: { doctorProviderId, liveVideoEnabled: false },
    });

    return NextResponse.json({ id, status: "scheduled", teleconsultSession }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create consultation request." }, { status: 500 });
  }
}
