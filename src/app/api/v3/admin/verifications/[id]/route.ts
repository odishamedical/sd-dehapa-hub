import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "verification_officer",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const action = body.action as "approve" | "reject" | "suspend";
    const reviewNote = String(body.reviewNote || "").trim();

    if (!["approve", "reject", "suspend"].includes(action)) {
      return NextResponse.json({ error: "Invalid verification action." }, { status: 400 });
    }

    const verRef = db.collection("credential_verifications").doc(id);
    const verSnap = await verRef.get();
    if (!verSnap.exists) {
      return NextResponse.json(
        { error: "Credential verification record not found." },
        { status: 404 }
      );
    }
    const ver = verSnap.data() as any;

    const registrationNumber = String(
      body.registrationNumber ?? ver.registrationNumber ?? ""
    ).trim();
    const verificationSource = String(
      body.verificationSource ?? ver.verificationSource ?? ver.issuingCouncil ?? ""
    ).trim();
    const evidenceRef = String(
      body.evidenceRef ?? ver.evidenceRef ?? ""
    ).trim();
    const registrationNotApplicable = Boolean(body.registrationNotApplicable);

    if (action === "approve") {
      if (!registrationNotApplicable && !registrationNumber) {
        return NextResponse.json(
          { error: "Registration number is required to approve professional credentials." },
          { status: 400 }
        );
      }
      if (!verificationSource || !evidenceRef) {
        return NextResponse.json(
          {
            error:
              "Verification source and evidence reference are strictly required before granting VERIFIED status.",
          },
          { status: 400 }
        );
      }
    }

    const nextStatus =
      action === "approve" ? "verified" : action === "suspend" ? "suspended" : "rejected";
    const directoryCredentialStatus =
      action === "approve" ? "verified" : action === "suspend" ? "suspended" : "unverified";
    const isVerified = action === "approve";

    const nowIso = new Date().toISOString();
    const history = Array.isArray(ver.history) ? [...ver.history] : [];
    history.push({
      action: action.toUpperCase(),
      actorEmail: ctx.email,
      note: reviewNote || `Credential marked as ${nextStatus}`,
      at: nowIso,
    });

    await verRef.set(
      {
        registrationNumber,
        verificationSource,
        evidenceRef,
        status: nextStatus,
        reviewerUid: ctx.uid,
        reviewerEmail: ctx.email,
        reviewedAt: FieldValue.serverTimestamp(),
        reviewNote,
        history,
      },
      { merge: true }
    );

    const provRef = db.collection("directory").doc(ver.providerId);
    const provSnap = await provRef.get();
    if (provSnap.exists) {
      await provRef.set(
        {
          credentialStatus: directoryCredentialStatus,
          verifiedByDoctor: isVerified,
          verified: isVerified,
          registrationNumber,
          verifiedByEmail: isVerified ? ctx.email : "",
          verifiedAt: isVerified ? FieldValue.serverTimestamp() : null,
          updatedBy: ctx.email,
          updatedAt: FieldValue.serverTimestamp(),
          version: FieldValue.increment(1),
        },
        { merge: true }
      );

      await provRef.collection("history").add({
        action: `CREDENTIAL_${action.toUpperCase()}`,
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        verificationId: id,
        registrationNumber,
        note: reviewNote,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    const auditAction =
      action === "approve"
        ? "APPROVE_CREDENTIAL_VERIFICATION"
        : action === "suspend"
        ? "SUSPEND_CREDENTIAL_VERIFICATION"
        : "REJECT_CREDENTIAL_VERIFICATION";

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: auditAction,
      targetType: "credential_verifications",
      targetId: id,
      reason: reviewNote || `Credential ${nextStatus} for ${ver.providerName}`,
      metadata: {
        providerId: ver.providerId,
        registrationNumber,
        verificationSource,
        evidenceRef,
        credentialStatus: directoryCredentialStatus,
      },
    });

    return NextResponse.json({
      id,
      status: nextStatus,
      directoryCredentialStatus,
      providerId: ver.providerId,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update credential verification." },
      { status: 500 }
    );
  }
}
