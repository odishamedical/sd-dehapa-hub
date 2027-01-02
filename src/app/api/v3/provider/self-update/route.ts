import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb, writeAuditEvent } from "@/lib/v3AdminServer";

const NON_SENSITIVE_FIELDS = new Set(["phone", "website", "opdTimings", "address", "locality"]);
const SENSITIVE_FIELDS = new Set(["name", "category", "subCategory", "registrationNumber"]);

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return NextResponse.json({ error: "Missing Bearer Firebase ID token." }, { status: 401 });
    }

    const decoded = await getAdminAuth().verifyIdToken(match[1].trim(), true);
    const uid = decoded.uid;
    const email = decoded.email || "";
    const body = await req.json();

    const providerId = String(body.providerId || "").trim();
    const proposed = body.changes && typeof body.changes === "object" ? body.changes : {};
    if (!providerId) {
      return NextResponse.json({ error: "providerId is required." }, { status: 400 });
    }

    const db = getAdminDb();
    const provRef = db.collection("directory").doc(providerId);
    const provSnap = await provRef.get();
    if (!provSnap.exists) {
      return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    }
    const prov = provSnap.data() as any;

    // Ownership boundary: only the verified/claimed ownerUid may self-update
    if (!prov.isClaimed || prov.ownerUid !== uid) {
      return NextResponse.json(
        { error: "Forbidden: Only the verified profile owner can submit self-updates." },
        { status: 403 }
      );
    }

    // Never allow self-granting credential verification or ownership changes
    if (
      proposed.credentialStatus !== undefined ||
      proposed.verifiedByDoctor !== undefined ||
      proposed.verified !== undefined ||
      proposed.ownerUid !== undefined ||
      proposed.isClaimed !== undefined
    ) {
      return NextResponse.json(
        { error: "Forbidden: Trust, ownership, and verification fields cannot be self-modified." },
        { status: 403 }
      );
    }

    const nonSensitiveUpdates: Record<string, any> = {};
    const sensitiveUpdates: Record<string, any> = {};

    for (const [k, v] of Object.entries(proposed)) {
      if (NON_SENSITIVE_FIELDS.has(k)) nonSensitiveUpdates[k] = String(v || "").trim();
      else if (SENSITIVE_FIELDS.has(k)) sensitiveUpdates[k] = String(v || "").trim();
    }

    if (Object.keys(nonSensitiveUpdates).length > 0) {
      const diffLog: Record<string, { previous: string; next: string }> = {};
      for (const [k, nextVal] of Object.entries(nonSensitiveUpdates)) {
        diffLog[k] = {
          previous: String(prov[k] ?? ""),
          next: String(nextVal ?? ""),
        };
      }

      await provRef.set(
        {
          ...nonSensitiveUpdates,
          updatedBy: email,
          updatedAt: FieldValue.serverTimestamp(),
          version: FieldValue.increment(1),
        },
        { merge: true }
      );

      await provRef.collection("history").add({
        action: "OWNER_CONTACT_OPD_SELF_UPDATE",
        actorUid: uid,
        actorEmail: email,
        changes: diffLog,
        createdAt: FieldValue.serverTimestamp(),
      });

      await writeAuditEvent({
        actorUid: uid,
        actorEmail: email,
        actorRole: "provider_manager",
        action: "OWNER_CONTACT_OPD_SELF_UPDATE",
        targetType: "directory",
        targetId: providerId,
        reason: `Owner updated contact/OPD fields for ${prov.name || providerId}`,
        metadata: { providerId, changes: diffLog },
      });
    }

    let requestId: string | null = null;
    if (Object.keys(sensitiveUpdates).length > 0) {
      requestId = `pcr-${Date.now().toString(36)}`;
      await db.collection("provider_change_requests").doc(requestId).set({
        providerId,
        providerName: prov.name || providerId,
        ownerUid: uid,
        ownerEmail: email,
        changeType: "sensitive",
        proposedChanges: sensitiveUpdates,
        status: "pending_review",
        createdAt: FieldValue.serverTimestamp(),
      });

      await writeAuditEvent({
        actorUid: uid,
        actorEmail: email,
        actorRole: "provider_manager",
        action: "SUBMIT_SENSITIVE_SELF_UPDATE",
        targetType: "provider_change_requests",
        targetId: requestId,
        reason: `Owner submitted sensitive changes for ${prov.name}`,
        metadata: { providerId, sensitiveFields: Object.keys(sensitiveUpdates) },
      });
    }

    return NextResponse.json({
      appliedNonSensitive: Object.keys(nonSensitiveUpdates),
      queuedSensitiveRequestId: requestId,
      status: requestId ? "pending_review" : "auto_applied",
    });
  } catch {
    return NextResponse.json({ error: "Self-update failed." }, { status: 401 });
  }
}
