import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, getAdminDb, verifyAdminRequest } from "@/lib/v3AdminServer";

export async function GET(req: NextRequest) {
  try {
    await verifyAdminRequest(req, ["super_admin", "platform_admin", "ads_manager"]);
    const db = getAdminDb();

    const from = req.nextUrl.searchParams.get("from") || "";
    const to = req.nextUrl.searchParams.get("to") || "";
    const format = req.nextUrl.searchParams.get("format") || "json";

    const [subsSnap, invSnap, paySnap] = await Promise.all([
      db.collection("subscriptions").get(),
      db.collection("invoices").get(),
      db.collection("payment_transactions").get(),
    ]);

    const subscriptions = subsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
    const activeSubscriptions = subscriptions.filter((s) => s.status === "active").length;

    let invoices = invSnap.docs.map((d) => {
      const data = d.data() as any;
      const createdAtIso = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : "";
      return { id: d.id, ...data, createdAtIso };
    });

    if (from) {
      invoices = invoices.filter((i) => !i.createdAtIso || i.createdAtIso.slice(0, 10) >= from);
    }
    if (to) {
      invoices = invoices.filter((i) => !i.createdAtIso || i.createdAtIso.slice(0, 10) <= to);
    }

    const nonCancelled = invoices.filter((i) => i.status !== "cancelled");
    const totalBilledInr = nonCancelled.reduce((acc, i) => acc + Number(i.totalInr || 0), 0);
    const outstandingBalanceInr = nonCancelled.reduce((acc, i) => acc + Number(i.balanceInr || 0), 0);

    const subscriptionRevenueInr = nonCancelled
      .filter((i) => i.category === "subscription")
      .reduce((acc, i) => acc + Number(i.totalInr || 0), 0);
    const adRevenueInr = nonCancelled
      .filter((i) => i.category === "advertisement")
      .reduce((acc, i) => acc + Number(i.totalInr || 0), 0);
    const featuredListingRevenueInr = nonCancelled
      .filter((i) => i.category === "featured_listing")
      .reduce((acc, i) => acc + Number(i.totalInr || 0), 0);

    const payments = paySnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
    const grossPaymentsReceivedInr = payments
      .filter((p) => p.transactionType === "payment" && p.status !== "failed")
      .reduce((acc, p) => acc + Number(p.amountInr || 0), 0);
    const refundsIssuedInr = payments
      .filter((p) => p.transactionType === "refund")
      .reduce((acc, p) => acc + Number(p.amountInr || 0), 0);
    const adjustmentsTotalInr = payments
      .filter((p) => p.transactionType === "adjustment")
      .reduce((acc, p) => acc + Number(p.amountInr || 0), 0);
    const netCollectionsInr = Math.max(0, grossPaymentsReceivedInr - refundsIssuedInr - adjustmentsTotalInr);
    const unreconciledCount = payments.filter((p) => p.reconciliationStatus !== "reconciled").length;

    if (format === "csv") {
      const rows = [
        ["InvoiceNumber", "Category", "Entity", "BillingPeriod", "SubtotalINR", "TaxPct", "TaxINR", "TotalINR", "PaidINR", "BalanceINR", "Status"].join(","),
        ...invoices.map((i) =>
          [
            i.invoiceNumber,
            i.category,
            `"${String(i.entityName || "").replace(/"/g, '""')}"`,
            `"${String(i.billingPeriod || "").replace(/"/g, '""')}"`,
            i.subtotalInr,
            i.taxRatePct,
            i.taxAmountInr,
            i.totalInr,
            i.paidInr,
            i.balanceInr,
            i.status,
          ].join(",")
        ),
      ];
      return new NextResponse(rows.join("\n"), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="dehapa-staging-revenue-report.csv"',
        },
      });
    }

    return NextResponse.json({
      livePaymentGatewayEnabled: false,
      kpis: {
        totalBilledInr: Math.round(totalBilledInr * 100) / 100,
        grossPaymentsReceivedInr: Math.round(grossPaymentsReceivedInr * 100) / 100,
        paymentsReceivedInr: Math.round(grossPaymentsReceivedInr * 100) / 100,
        refundsIssuedInr: Math.round(refundsIssuedInr * 100) / 100,
        adjustmentsTotalInr: Math.round(adjustmentsTotalInr * 100) / 100,
        netCollectionsInr: Math.round(netCollectionsInr * 100) / 100,
        outstandingBalanceInr: Math.round(outstandingBalanceInr * 100) / 100,
        activeSubscriptions,
        subscriptionRevenueInr: Math.round(subscriptionRevenueInr * 100) / 100,
        adRevenueInr: Math.round(adRevenueInr * 100) / 100,
        featuredListingRevenueInr: Math.round(featuredListingRevenueInr * 100) / 100,
        unreconciledCount,
      },
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load revenue overview." }, { status: 500 });
  }
}
