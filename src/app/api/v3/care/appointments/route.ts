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
      "hospital_manager",
      "clinician",
    ]);
    const db = getAdminDb();

    const snap = await db.collection("appointments").orderBy("createdAt", "desc").limit(150).get();
    let appointments = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        patientUid: data.patientUid || "",
        patientName: data.patientName || "",
        doctorProviderId: data.doctorProviderId || "",
        doctorName: data.doctorName || "",
        hospitalId: data.hospitalId || "",
        hospitalName: data.hospitalName || "",
        appointmentDate: data.appointmentDate || "",
        slotTime: data.slotTime || "",
        consultationType: data.consultationType || "in_person_opd",
        status: data.status || "pending",
        history: Array.isArray(data.history) ? data.history : [],
      };
    });

    if (ctx.role === "hospital_manager") {
      appointments = appointments.filter((a) => ctx.assignedHospitalIds.includes(a.hospitalId));
    }

    return NextResponse.json({ appointments });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load appointments." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "hospital_manager",
    ]);
    const body = await req.json();
    const db = getAdminDb();

    const patientUid = String(body.patientUid || "syn-patient-001").trim();
    const patientName = String(body.patientName || "Synthetic Patient").trim();
    const doctorProviderId = String(body.doctorProviderId || "").trim();
    const doctorName = String(body.doctorName || doctorProviderId).trim();
    const hospitalId = String(body.hospitalId || "").trim();
    const hospitalName = String(body.hospitalName || hospitalId).trim();
    const appointmentDate = String(body.appointmentDate || "").trim();
    const slotTime = String(body.slotTime || "").trim();
    const consultationType = body.consultationType === "teleconsult" ? "teleconsult" : "in_person_opd";

    if (!doctorProviderId || !hospitalId || !appointmentDate || !slotTime) {
      return NextResponse.json(
        { error: "doctorProviderId, hospitalId, appointmentDate, and slotTime are required." },
        { status: 400 }
      );
    }

    if (ctx.role === "hospital_manager" && !ctx.assignedHospitalIds.includes(hospitalId)) {
      return NextResponse.json(
        { error: "Forbidden: Hospital Manager can only schedule appointments for assigned hospitals." },
        { status: 403 }
      );
    }

    const id = `apt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const safeSlot = slotTime.replace(/[^a-zA-Z0-9]/g, "-");
    const slotLockId = `slot_${doctorProviderId}_${appointmentDate}_${safeSlot}`;
    const lockRef = db.collection("appointment_slot_locks").doc(slotLockId);
    const aptRef = db.collection("appointments").doc(id);

    try {
      await db.runTransaction(async (tx) => {
        const lockSnap = await tx.get(lockRef);
        if (
          lockSnap.exists &&
          ["pending", "confirmed", "rescheduled"].includes((lockSnap.data() as any)?.status)
        ) {
          throw new AdminAuthError(
            409,
            `Schedule conflict: Dr. ${doctorName} already has an active appointment on ${appointmentDate} at ${slotTime}.`
          );
        }

        tx.set(lockRef, {
          appointmentId: id,
          doctorProviderId,
          appointmentDate,
          slotTime,
          status: "pending",
          updatedAt: FieldValue.serverTimestamp(),
        });

        tx.set(aptRef, {
          patientUid,
          patientName,
          doctorProviderId,
          doctorName,
          hospitalId,
          hospitalName,
          appointmentDate,
          slotTime,
          consultationType,
          slotLockId,
          status: "pending",
          history: [{ action: "CREATED", actorEmail: ctx.email, note: `${appointmentDate} ${slotTime}`, at: nowIso }],
          createdBy: ctx.email,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      });
    } catch (txErr: any) {
      if (txErr instanceof AdminAuthError) throw txErr;
      return NextResponse.json(
        { error: "Schedule conflict: concurrent booking detected for this slot." },
        { status: 409 }
      );
    }

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_APPOINTMENT",
      targetType: "appointments",
      targetId: id,
      reason: `Scheduled appointment for ${patientName} with ${doctorName}`,
      metadata: { doctorProviderId, hospitalId, appointmentDate, slotTime },
    });

    return NextResponse.json({ id, status: "pending" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create appointment." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "hospital_manager",
    ]);
    const body = await req.json();
    const db = getAdminDb();

    const id = String(body.id || "").trim();
    const status = String(body.status || "").trim();
    if (!id || !["pending", "confirmed", "completed", "cancelled", "rescheduled"].includes(status)) {
      return NextResponse.json({ error: "Valid appointment id and status are required." }, { status: 400 });
    }

    const ref = db.collection("appointments").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }
    const cur = snap.data() as any;

    if (ctx.role === "hospital_manager" && !ctx.assignedHospitalIds.includes(cur.hospitalId)) {
      return NextResponse.json(
        { error: "Forbidden: Appointment belongs to an unassigned hospital." },
        { status: 403 }
      );
    }

    const history = Array.isArray(cur.history) ? [...cur.history] : [];
    history.push({
      action: status.toUpperCase(),
      actorEmail: ctx.email,
      note: body.note || `Status changed to ${status}`,
      at: new Date().toISOString(),
    });

    await ref.set(
      {
        status,
        ...(body.appointmentDate ? { appointmentDate: String(body.appointmentDate) } : {}),
        ...(body.slotTime ? { slotTime: String(body.slotTime) } : {}),
        history,
        updatedBy: ctx.email,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    if (cur.slotLockId) {
      await db
        .collection("appointment_slot_locks")
        .doc(cur.slotLockId)
        .set({ status, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_APPOINTMENT_STATUS",
      targetType: "appointments",
      targetId: id,
      reason: `Appointment ${id} -> ${status}`,
      metadata: { status },
    });

    return NextResponse.json({ id, status });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update appointment." }, { status: 500 });
  }
}
