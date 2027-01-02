import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminAuth,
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

    const action = body.action as "approve" | "reject" | "request_info";
    const reviewNote = String(body.reviewNote || "").trim();

    if (!["approve", "reject", "request_info"].includes(action)) {
      return NextResponse.json({ error: "Invalid claim action." }, { status: 400 });
    }

    const claimRef = db.collection("profile_claims").doc(id);
    const claimSnap = await claimRef.get();
    if (!claimSnap.exists) {
      return NextResponse.json({ error: "Claim record not found." }, { status: 404 });
    }
    const claim = claimSnap.data() as any;

    // Reject arbitrary ownerUid overrides on claim review
    if (body.ownerUid !== undefined || body.overrideOwnerUid !== undefined) {
      return NextResponse.json(
        {
          error:
            "Rejected: Arbitrary ownerUid assignment is forbidden. Ownership binds strictly to the authenticated claimant UID.",
        },
        { status: 400 }
      );
    }

    const provRef = db.collection("directory").doc(claim.providerId);
    const provSnap = await provRef.get();

    if (action === "approve") {
      if (!claim.applicantUid) {
        return NextResponse.json(
          { error: "Rejected: Claim lacks an authenticated Firebase applicantUid." },
          { status: 400 }
        );
      }
      try {
        await getAdminAuth().getUser(claim.applicantUid);
      } catch {
        return NextResponse.json(
          { error: "Rejected: Claimant UID does not exist in Firebase Authentication." },
          { status: 400 }
        );
      }

      if (provSnap.exists) {
        const prov = provSnap.data() as any;
        if (
          prov.isClaimed ||
          prov.claimStatus === "claimed" ||
          (prov.ownerUid && prov.ownerUid !== claim.applicantUid)
        ) {
          return NextResponse.json(
            {
              error:
                "Conflict: Existing ownership cannot be replaced by claim approval without a separate ownership transfer workflow.",
            },
            { status: 409 }
          );
        }
      }
    }

    const nextStatus =
      action === "approve"
        ? "approved"
        : action === "reject"
        ? "rejected"
        : "more_info_requested";

    const nowIso = new Date().toISOString();
    const history = Array.isArray(claim.history) ? [...claim.history] : [];
    history.push({
      action: action.toUpperCase(),
      actorEmail: ctx.email,
      note: reviewNote || `Claim marked as ${nextStatus}`,
      at: nowIso,
    });

    await claimRef.set(
      {
        status: nextStatus,
        reviewerUid: ctx.uid,
        reviewerEmail: ctx.email,
        reviewedAt: FieldValue.serverTimestamp(),
        reviewNote,
        history,
      },
      { merge: true }
    );

    if (provSnap.exists) {
      const prov = provSnap.data() as any;

      if (action === "approve") {
        // CRITICAL: Claim approval ONLY grants ownership to the verified claimant UID. It NEVER changes credentialStatus / verifiedByDoctor / verified.
        await provRef.set(
          {
            claimStatus: "claimed",
            isClaimed: true,
            ownerUid: claim.applicantUid,
            claimedByEmail: claim.applicantEmail || "",
            claimedAt: FieldValue.serverTimestamp(),
            updatedBy: ctx.email,
            updatedAt: FieldValue.serverTimestamp(),
            version: FieldValue.increment(1),
          },
          { merge: true }
        );
      } else if (action === "reject" && prov.claimStatus === "pending") {
        await provRef.set(
          {
            claimStatus: "unclaimed",
            isClaimed: false,
            updatedBy: ctx.email,
            updatedAt: FieldValue.serverTimestamp(),
            version: FieldValue.increment(1),
          },
          { merge: true }
        );
      }

      await provRef.collection("history").add({
        action: `CLAIM_${action.toUpperCase()}`,
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        claimId: id,
        note: reviewNote,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    const auditAction =
      action === "approve"
        ? "APPROVE_PROFILE_CLAIM"
        : action === "reject"
        ? "REJECT_PROFILE_CLAIM"
        : "REQUEST_CLAIM_INFO";

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: auditAction,
      targetType: "profile_claims",
      targetId: id,
      reason: reviewNote || `Claim ${nextStatus} for ${claim.providerName || claim.providerId || id}`,
      metadata: {
        providerId: claim.providerId || "",
        applicantEmail: claim.applicantEmail || claim.claimantEmail || "",
        credentialStatusUntouched: true,
      },
    });

    return NextResponse.json({
      id,
      status: nextStatus,
      providerId: claim.providerId,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to review profile claim." }, { status: 500 });
  }
}
