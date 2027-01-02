import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb, writeAuditEvent } from "@/lib/v3AdminServer";

async function verifySignedInUser(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    return await getAdminAuth().verifyIdToken(match[1].trim(), true);
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const decoded = await verifySignedInUser(req);
  if (!decoded) {
    return NextResponse.json({ error: "Missing or invalid Bearer token." }, { status: 401 });
  }

  const patientUid = req.nextUrl.searchParams.get("patientUid") || decoded.uid;
  const db = getAdminDb();

  // Check caller's role
  const adminDoc = await db.collection("admin_users").doc(decoded.uid).get();
  const role = adminDoc.exists ? (adminDoc.data() as any).role : "patient";

  // Privacy Guardrail:
  // 1. Patient owner can read their own records.
  // 2. Authorized clinician can read ONLY if an active consent exists in patient_consents.
  // 3. Super Admin / Platform Admin / Hospital Manager do NOT have unrestricted access!
  let authorized = decoded.uid === patientUid;
  if (!authorized && role === "clinician") {
    const consentSnap = await db
      .collection("patient_consents")
      .where("patientUid", "==", patientUid)
      .where("granteeUid", "==", decoded.uid)
      .where("status", "==", "active")
      .limit(1)
      .get();
    authorized = !consentSnap.empty;
  }

  if (!authorized) {
    await writeAuditEvent({
      actorUid: decoded.uid,
      actorEmail: decoded.email || "",
      actorRole: role,
      action: "DENIED_PATIENT_RECORD_ACCESS",
      targetType: "patient_health_records",
      targetId: patientUid,
      reason: "Blocked unrestricted access to private patient medical records without active consent",
    });
    return NextResponse.json(
      {
        error:
          "Forbidden: Access to private patient medical records requires patient ownership or active patient consent. Super Admin does not have unrestricted access.",
      },
      { status: 403 }
    );
  }

  const recSnap = await db
    .collection("patient_health_records")
    .where("patientUid", "==", patientUid)
    .get();

  const records = recSnap.docs.map((d) => {
    const data = d.data() as any;
    return {
      id: d.id,
      patientUid: data.patientUid,
      recordType: data.recordType || "synthetic_summary",
      summary: data.summary || "",
      protectedDocRef: data.protectedDocRef || "",
      createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
    };
  });

  await writeAuditEvent({
    actorUid: decoded.uid,
    actorEmail: decoded.email || "",
    actorRole: role,
    action: "READ_PATIENT_HEALTH_RECORD",
    targetType: "patient_health_records",
    targetId: patientUid,
    reason: `Authorized read (${records.length} synthetic records)`,
  });

  return NextResponse.json({ records });
}

export async function POST(req: NextRequest) {
  const decoded = await verifySignedInUser(req);
  if (!decoded) {
    return NextResponse.json({ error: "Missing or invalid Bearer token." }, { status: 401 });
  }
  const body = await req.json();
  const patientUid = String(body.patientUid || decoded.uid).trim();
  const summary = String(body.summary || "").trim();

  if (!summary) {
    return NextResponse.json({ error: "Record summary is required." }, { status: 400 });
  }
  if (patientUid !== decoded.uid) {
    return NextResponse.json(
      { error: "Forbidden: Only the patient owner can upload personal synthetic health records." },
      { status: 403 }
    );
  }

  const db = getAdminDb();
  const id = `phr-${Date.now().toString(36)}`;
  await db.collection("patient_health_records").doc(id).set({
    patientUid,
    recordType: String(body.recordType || "synthetic_lab_summary"),
    summary,
    protectedDocRef: String(body.protectedDocRef || "staging-vault://synthetic-record.pdf"),
    syntheticOnly: true,
    createdAt: FieldValue.serverTimestamp(),
  });

  await writeAuditEvent({
    actorUid: decoded.uid,
    actorEmail: decoded.email || "",
    actorRole: "patient",
    action: "CREATE_PATIENT_HEALTH_RECORD",
    targetType: "patient_health_records",
    targetId: id,
    reason: "Patient created synthetic health record",
  });

  return NextResponse.json({ id }, { status: 201 });
}
