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

    const action = body.action as "issue" | "cancel";
    if (!["issue", "cancel"].includes(action)) {
      return NextResponse.json({ error: "Invalid invoice action." }, { status: 400 });
    }

    const ref = db.collection("invoices").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }
    const cur = snap.data() as any;
    const nextStatus = action === "issue" ? "issued" : "cancelled";

    const history = Array.isArray(cur.history) ? [...cur.history] : [];
    history.push({
      action: action.toUpperCase(),
      actorEmail: ctx.email,
      note: body.note || `Invoice marked as ${nextStatus}`,
      at: new Date().toISOString(),
    });

    await ref.set(
      {
        status: nextStatus,
        ...(action === "cancel" ? { balanceInr: 0 } : {}),
        history,
        updatedBy: ctx.email,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // Link invoice reference to Batch D ad campaign if campaignId is set
    if (action === "issue" && cur.campaignId) {
      await db.collection("ad_campaigns").doc(cur.campaignId).set(
        {
          invoiceId: id,
          invoiceNumber: cur.invoiceNumber,
          paymentStatus: "invoiced",
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: action === "issue" ? "ISSUE_INVOICE" : "CANCEL_INVOICE",
      targetType: "invoices",
      targetId: id,
      reason: body.note || `Invoice ${cur.invoiceNumber} ${nextStatus}`,
      metadata: { invoiceNumber: cur.invoiceNumber, totalInr: cur.totalInr },
    });

    return NextResponse.json({ id, status: nextStatus });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update invoice." }, { status: 500 });
  }
}
