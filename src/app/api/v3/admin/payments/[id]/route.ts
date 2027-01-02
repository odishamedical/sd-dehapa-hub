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
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const reconciliationStatus = body.reconciliationStatus as
      | "unreconciled"
      | "reconciled"
      | "disputed";
    if (!["unreconciled", "reconciled", "disputed"].includes(reconciliationStatus)) {
      return NextResponse.json({ error: "Invalid reconciliation status." }, { status: 400 });
    }

    const ref = db.collection("payment_transactions").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
    }

    await ref.set(
      {
        reconciliationStatus,
        reconciledBy: ctx.email,
        reconciledAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "RECONCILE_PAYMENT",
      targetType: "payment_transactions",
      targetId: id,
      reason: `Marked payment ${id} as ${reconciliationStatus}`,
      metadata: { reconciliationStatus },
    });

    return NextResponse.json({ id, reconciliationStatus });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to reconcile payment." }, { status: 500 });
  }
}
