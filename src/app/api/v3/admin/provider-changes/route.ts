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
    await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const db = getAdminDb();

    const snap = await db
      .collection("provider_change_requests")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();

    const requests = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        providerId: data.providerId || "",
        providerName: data.providerName || "",
        ownerUid: data.ownerUid || "",
        ownerEmail: data.ownerEmail || "",
        changeType: data.changeType || "sensitive",
        proposedChanges: data.proposedChanges || {},
        status: data.status || "pending_review",
        reviewedBy: data.reviewedBy || null,
        reviewedAt: data.reviewedAt?.toDate ? data.reviewedAt.toDate().toISOString() : null,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      };
    });

    return NextResponse.json({ requests });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load provider change requests." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const body = await req.json();
    const db = getAdminDb();

    const requestId = String(body.requestId || "").trim();
    const action = body.action as "approve" | "reject";
    if (!requestId || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "requestId and valid action are required." }, { status: 400 });
    }

    const reqRef = db.collection("provider_change_requests").doc(requestId);
    const reqSnap = await reqRef.get();
    if (!reqSnap.exists) {
      return NextResponse.json({ error: "Change request not found." }, { status: 404 });
    }
    const changeReq = reqSnap.data() as any;

    if (action === "approve" && changeReq.providerId) {
      const provRef = db.collection("directory").doc(changeReq.providerId);
      const provSnap = await provRef.get();
      if (provSnap.exists) {
        await provRef.set(
          {
            ...(changeReq.proposedChanges || {}),
            updatedBy: ctx.email,
            updatedAt: FieldValue.serverTimestamp(),
            version: FieldValue.increment(1),
          },
          { merge: true }
        );
        await provRef.collection("history").add({
          action: "SENSITIVE_SELF_UPDATE_APPROVED",
          actorEmail: ctx.email,
          requestId,
          changes: changeReq.proposedChanges || {},
          createdAt: FieldValue.serverTimestamp(),
        });
      }
    }

    const nextStatus = action === "approve" ? "approved" : "rejected";
    await reqRef.set(
      {
        status: nextStatus,
        reviewedBy: ctx.email,
        reviewedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action:
        action === "approve"
          ? "APPROVE_PROVIDER_SENSITIVE_CHANGE"
          : "REJECT_PROVIDER_SENSITIVE_CHANGE",
      targetType: "provider_change_requests",
      targetId: requestId,
      reason: `Sensitive provider change ${nextStatus} for ${changeReq.providerName}`,
      metadata: { providerId: changeReq.providerId },
    });

    return NextResponse.json({ id: requestId, status: nextStatus });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to process change request." }, { status: 500 });
  }
}
