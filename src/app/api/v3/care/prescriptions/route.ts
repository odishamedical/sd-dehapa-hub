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
      "clinician",
    ]);
    const db = getAdminDb();

    const snap = await db.collection("prescriptions").orderBy("createdAt", "desc").limit(150).get();
    const prescriptions = snap.docs.map((d) => {
      const data = d.data() as any;
      const isAuthor = ctx.role === "clinician" && data.clinicianUid === ctx.uid;
      return {
        id: d.id,
        patientUid: data.patientUid || "",
        patientName: data.patientName || "",
        clinicianUid: data.clinicianUid || "",
        clinicianEmail: data.clinicianEmail || "",
        clinicianName: data.clinicianName || "",
        // Minimum necessary: platform admins see operational status only, not clinical medication details
        medicationsSummary: isAuthor
          ? data.medicationsSummary || ""
          : "[Protected Clinical Content — Authorized Clinician/Patient Only]",
        status: data.status || "draft",
        version: Number(data.version || 1),
        history: Array.isArray(data.history) ? data.history : [],
      };
    });

    return NextResponse.json({ prescriptions });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load prescriptions." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    // Strictly authorized clinicians ONLY
    const ctx = await verifyAdminRequest(req, ["clinician"]);
    const body = await req.json();
    const db = getAdminDb();

    const patientUid = String(body.patientUid || "").trim();
    const patientName = String(body.patientName || "Synthetic Patient").trim();
    const medicationsSummary = String(body.medicationsSummary || "").trim();

    if (!patientUid || !medicationsSummary) {
      return NextResponse.json(
        { error: "patientUid and medicationsSummary are required." },
        { status: 400 }
      );
    }

    const id = `rx-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();

    await db.collection("prescriptions").doc(id).set({
      patientUid,
      patientName,
      clinicianUid: ctx.uid,
      clinicianEmail: ctx.email,
      clinicianName: String(body.clinicianName || ctx.email).trim(),
      medicationsSummary,
      status: "draft",
      version: 1,
      history: [{ action: "CREATED_DRAFT", actorEmail: ctx.email, note: "Synthetic draft Rx", at: nowIso }],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_PRESCRIPTION_DRAFT",
      targetType: "prescriptions",
      targetId: id,
      reason: `Clinician created draft Rx for ${patientName}`,
      metadata: { patientUid },
    });

    return NextResponse.json({ id, status: "draft", version: 1 }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create prescription." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    // Strictly authorized clinicians ONLY
    const ctx = await verifyAdminRequest(req, ["clinician"]);
    const body = await req.json();
    const db = getAdminDb();

    const id = String(body.id || "").trim();
    const status = String(body.status || "").trim();
    if (!id || !["finalized", "cancelled"].includes(status)) {
      return NextResponse.json({ error: "Valid prescription id and status are required." }, { status: 400 });
    }

    const ref = db.collection("prescriptions").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Prescription not found." }, { status: 404 });
    }
    const cur = snap.data() as any;

    if (cur.clinicianUid !== ctx.uid) {
      return NextResponse.json(
        { error: "Forbidden: Only the prescribing clinician can finalize or cancel this prescription." },
        { status: 403 }
      );
    }

    if (cur.status === "finalized") {
      return NextResponse.json(
        {
          error:
            "Conflict: Finalized prescriptions are immutable and cannot be silently altered.",
        },
        { status: 409 }
      );
    }

    const history = Array.isArray(cur.history) ? [...cur.history] : [];
    history.push({
      action: status.toUpperCase(),
      actorEmail: ctx.email,
      note: body.note || `Prescription ${status}`,
      at: new Date().toISOString(),
    });

    await ref.set(
      {
        status,
        version: FieldValue.increment(1),
        history,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: status === "finalized" ? "FINALIZE_PRESCRIPTION" : "CANCEL_PRESCRIPTION",
      targetType: "prescriptions",
      targetId: id,
      reason: `Clinician ${status} Rx ${id}`,
      metadata: { patientUid: cur.patientUid },
    });

    return NextResponse.json({ id, status });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update prescription." }, { status: 500 });
  }
}
