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
      .collection("payment_transactions")
      .orderBy("createdAt", "desc")
      .limit(150)
      .get();

    const payments = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        invoiceId: data.invoiceId || "",
        invoiceNumber: data.invoiceNumber || "",
        transactionType: data.transactionType || "payment",
        amountInr: Number(data.amountInr || 0),
        paymentMethod: data.paymentMethod || "synthetic_upi",
        paymentRef: data.paymentRef || "",
        status: data.status || "recorded",
        reconciliationStatus: data.reconciliationStatus || "unreconciled",
        reason: data.reason || "",
        recordedBy: data.recordedBy || "",
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      };
    });

    return NextResponse.json({ payments, livePaymentGatewayEnabled: false });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load payment records." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const body = await req.json();
    const db = getAdminDb();

    const invoiceId = String(body.invoiceId || "").trim();
    const transactionType = ["payment", "refund", "adjustment"].includes(body.transactionType)
      ? body.transactionType
      : "payment";
    const amountInr = Number(body.amountInr || 0);
    const paymentMethod = String(body.paymentMethod || "synthetic_upi").trim();
    const paymentRef = String(
      body.paymentRef || `SYN-${Date.now().toString(36).toUpperCase()}`
    ).trim();
    const reason = String(body.reason || "").trim();

    if (!invoiceId || amountInr <= 0 || !Number.isFinite(amountInr)) {
      return NextResponse.json(
        { error: "Valid invoiceId and positive amountInr are required." },
        { status: 400 }
      );
    }
    if ((transactionType === "refund" || transactionType === "adjustment") && !reason) {
      return NextResponse.json(
        { error: "An explicit reason is required for every refund or billing adjustment." },
        { status: 400 }
      );
    }

    // Duplicate paymentRef prevention
    const dupPaySnap = await db
      .collection("payment_transactions")
      .where("paymentRef", "==", paymentRef)
      .limit(1)
      .get();
    if (!dupPaySnap.empty) {
      return NextResponse.json(
        { error: `Duplicate payment reference '${paymentRef}' rejected.` },
        { status: 409 }
      );
    }

    const invRef = db.collection("invoices").doc(invoiceId);
    const invSnap = await invRef.get();
    if (!invSnap.exists) {
      return NextResponse.json({ error: "Target invoice not found." }, { status: 404 });
    }
    const inv = invSnap.data() as any;

    if (inv.status === "cancelled" || inv.status === "draft") {
      return NextResponse.json(
        { error: `Cannot record ${transactionType} on a ${inv.status} invoice.` },
        { status: 400 }
      );
    }

    const curPaid = Number(inv.paidInr || 0);
    const totalInr = Number(inv.totalInr || 0);
    const curBalance = Number(inv.balanceInr ?? Math.max(0, totalInr - curPaid));

    if (transactionType === "payment" && amountInr > curBalance) {
      return NextResponse.json(
        {
          error: `Overpayment blocked: Payment ₹${amountInr} exceeds remaining balance ₹${curBalance}.`,
        },
        { status: 400 }
      );
    }
    if ((transactionType === "refund" || transactionType === "adjustment") && amountInr > curPaid) {
      return NextResponse.json(
        {
          error: `Negative balance blocked: ${transactionType} ₹${amountInr} exceeds paid amount ₹${curPaid}.`,
        },
        { status: 400 }
      );
    }

    const payId = `pay-${Date.now().toString(36)}`;
    await db.collection("payment_transactions").doc(payId).set({
      invoiceId,
      invoiceNumber: inv.invoiceNumber || invoiceId,
      transactionType,
      amountInr,
      paymentMethod,
      paymentRef,
      status: "recorded",
      reconciliationStatus: "unreconciled",
      reason,
      syntheticOnly: true,
      recordedBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
    });

    const nextPaid =
      transactionType === "payment"
        ? Math.round((curPaid + amountInr) * 100) / 100
        : Math.max(0, Math.round((curPaid - amountInr) * 100) / 100);
    const nextBalance = Math.max(0, Math.round((totalInr - nextPaid) * 100) / 100);
    const nextInvStatus = nextBalance === 0 ? "paid" : "issued";

    const history = Array.isArray(inv.history) ? [...inv.history] : [];
    history.push({
      action: transactionType.toUpperCase(),
      actorEmail: ctx.email,
      note: `${transactionType} ₹${amountInr} (${paymentRef})`,
      at: new Date().toISOString(),
    });

    await invRef.set(
      {
        paidInr: nextPaid,
        balanceInr: nextBalance,
        status: nextInvStatus,
        history,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    if (inv.campaignId) {
      await db.collection("ad_campaigns").doc(inv.campaignId).set(
        {
          paymentStatus: nextInvStatus === "paid" ? "paid" : "partial",
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action:
        transactionType === "payment"
          ? "RECORD_SYNTHETIC_PAYMENT"
          : "RECORD_REFUND_ADJUSTMENT",
      targetType: "payment_transactions",
      targetId: payId,
      reason: reason || `${transactionType} ₹${amountInr} on ${inv.invoiceNumber}`,
      metadata: { invoiceId, invoiceNumber: inv.invoiceNumber, amountInr, paymentRef },
    });

    return NextResponse.json(
      { id: payId, invoiceStatus: nextInvStatus, paidInr: nextPaid, balanceInr: nextBalance },
      { status: 201 }
    );
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to record payment transaction." }, { status: 500 });
  }
}
