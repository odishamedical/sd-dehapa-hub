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
  const db = getAdminDb();
  const snap = await db.collection("patient_consents").orderBy("grantedAt", "desc").limit(100).get();
  const adminDoc = await db.collection("admin_users").doc(decoded.uid).get();
  const role = adminDoc.exists ? (adminDoc.data() as any).role : "patient";

  const consents = snap.docs
    .map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        patientUid: data.patientUid || "",
        patientName: data.patientName || "",
        granteeUid: data.granteeUid || "",
        granteeEmail: data.granteeEmail || "",
        scope: data.scope || "read_records",
        status: data.status || "active",
        grantedAt: data.grantedAt?.toDate ? data.grantedAt.toDate().toISOString() : null,
        revokedAt: data.revokedAt?.toDate ? data.revokedAt.toDate().toISOString() : null,
      };
    })
    .filter(
      (c) =>
        ["super_admin", "platform_admin"].includes(role) ||
        c.patientUid === decoded.uid ||
        c.granteeUid === decoded.uid
    );

  return NextResponse.json({ consents });
}

export async function POST(req: NextRequest) {
  const decoded = await verifySignedInUser(req);
  if (!decoded) {
    return NextResponse.json({ error: "Missing or invalid Bearer token." }, { status: 401 });
  }
  const body = await req.json();
  const patientUid = String(body.patientUid || decoded.uid).trim();
  const granteeUid = String(body.granteeUid || "").trim();

  // Only the patient themselves can grant consent to their own medical records
  if (patientUid !== decoded.uid) {
    return NextResponse.json(
      { error: "Forbidden: Only the patient owner can grant consent for their health records." },
      { status: 403 }
    );
  }
  if (!granteeUid) {
    return NextResponse.json({ error: "granteeUid is required." }, { status: 400 });
  }

  const db = getAdminDb();
  const id = `cns-${Date.now().toString(36)}`;
  await db.collection("patient_consents").doc(id).set({
    patientUid,
    patientName: String(body.patientName || decoded.email || "Synthetic Patient"),
    granteeUid,
    granteeEmail: String(body.granteeEmail || "").trim(),
    scope: "read_records",
    status: "active",
    grantedAt: FieldValue.serverTimestamp(),
    revokedAt: null,
  });

  await writeAuditEvent({
    actorUid: decoded.uid,
    actorEmail: decoded.email || "",
    actorRole: "patient",
    action: "GRANT_PATIENT_CONSENT",
    targetType: "patient_consents",
    targetId: id,
    reason: `Patient granted read_records consent to ${granteeUid}`,
    metadata: { granteeUid },
  });

  return NextResponse.json({ id, status: "active" }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const decoded = await verifySignedInUser(req);
  if (!decoded) {
    return NextResponse.json({ error: "Missing or invalid Bearer token." }, { status: 401 });
  }
  const body = await req.json();
  const id = String(body.id || "").trim();
  if (!id) {
    return NextResponse.json({ error: "Consent id is required." }, { status: 400 });
  }

  const db = getAdminDb();
  const ref = db.collection("patient_consents").doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Consent record not found." }, { status: 404 });
  }
  const cur = snap.data() as any;

  if (cur.patientUid !== decoded.uid) {
    return NextResponse.json(
      { error: "Forbidden: Only the patient owner can revoke this consent." },
      { status: 403 }
    );
  }

  await ref.set(
    { status: "revoked", revokedAt: FieldValue.serverTimestamp() },
    { merge: true }
  );

  await writeAuditEvent({
    actorUid: decoded.uid,
    actorEmail: decoded.email || "",
    actorRole: "patient",
    action: "REVOKE_PATIENT_CONSENT",
    targetType: "patient_consents",
    targetId: id,
    reason: `Patient revoked consent from ${cur.granteeUid}`,
    metadata: { granteeUid: cur.granteeUid },
  });

  return NextResponse.json({ id, status: "revoked" });
}
