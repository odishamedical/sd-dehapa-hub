"use client";

import React, { useCallback, useEffect, useState } from "react";
import { V3AdminRole } from "@/lib/v3AdminRoles";
import {
  InvoiceRecord,
  PaymentTransactionRecord,
  SUBSCRIPTION_TIER_PRICING_INR,
  SubscriptionRecord,
} from "@/lib/v3BatchFSchema";
import {
  BadgeIndianRupee,
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  Receipt,
  Repeat,
  X,
} from "lucide-react";

interface Props {
  role: V3AdminRole;
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string | null) => void;
}

export default function V3RevenueModule({ role, authedFetch, onToast }: Props) {
  const [tab, setTab] = useState<"overview" | "subscriptions" | "invoices" | "payments">("overview");
  const [kpis, setKpis] = useState<any>(null);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [payments, setPayments] = useState<PaymentTransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Date range filters
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Modals
  const [subOpen, setSubOpen] = useState(false);
  const [subForm, setSubForm] = useState({
    providerId: "stg-doc-001",
    providerName: "Dr. Test Aarav Sen",
    tier: "growth",
  });

  const [invOpen, setInvOpen] = useState(false);
  const [invForm, setInvForm] = useState({
    category: "advertisement",
    entityName: "DEHAPA Awareness Partner (Synthetic)",
    billingPeriod: "Jan 2027",
    description: "Homepage Top Banner Placement",
    unitPriceInr: 5000,
    taxRatePct: 18,
  });

  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({
    invoiceId: "",
    transactionType: "payment",
    amountInr: 5900,
    paymentMethod: "synthetic_upi",
    reason: "Synthetic staging settlement",
  });

  const isFinanceAdmin = ["super_admin", "platform_admin"].includes(role);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (fromDate) q.set("from", fromDate);
      if (toDate) q.set("to", toDate);

      const [revData, subData, invData] = await Promise.all([
        authedFetch(`/api/v3/admin/revenue?${q.toString()}`),
        authedFetch("/api/v3/admin/subscriptions"),
        authedFetch("/api/v3/admin/invoices"),
      ]);
      setKpis(revData.kpis || null);
      setSubscriptions(subData.subscriptions || []);
      const invList = invData.invoices || [];
      setInvoices(invList);
      const issued = invList.find((i: InvoiceRecord) => i.status === "issued");
      if (issued && !payForm.invoiceId) {
        setPayForm((f) => ({ ...f, invoiceId: issued.id, amountInr: issued.balanceInr || issued.totalInr }));
      }
      if (isFinanceAdmin) {
        const payData = await authedFetch("/api/v3/admin/payments");
        setPayments(payData.payments || []);
      }
    } catch (err: any) {
      onToast(err.message || "Failed to load revenue data.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, fromDate, toDate, isFinanceAdmin, onToast, payForm.invoiceId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateSub = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch("/api/v3/admin/subscriptions", {
        method: "POST",
        body: JSON.stringify(subForm),
      });
      onToast(`Created ${subForm.tier} subscription for ${subForm.providerName}.`);
      setSubOpen(false);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateInv = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authedFetch("/api/v3/admin/invoices", {
        method: "POST",
        body: JSON.stringify({
          category: invForm.category,
          entityName: invForm.entityName,
          billingPeriod: invForm.billingPeriod,
          taxRatePct: Number(invForm.taxRatePct),
          lineItems: [
            {
              description: invForm.description,
              qty: 1,
              unitPriceInr: Number(invForm.unitPriceInr),
            },
          ],
        }),
      });
      onToast(`Created draft invoice ${res.invoiceNumber} (Total ₹${res.totalInr} incl. 18% GST).`);
      setInvOpen(false);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleInvoiceAction = async (id: string, action: "issue" | "cancel") => {
    try {
      await authedFetch(`/api/v3/admin/invoices/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      onToast(`Invoice ${action}d.`);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch("/api/v3/admin/payments", {
        method: "POST",
        body: JSON.stringify(payForm),
      });
      onToast(`Recorded synthetic ${payForm.transactionType} of ₹${payForm.amountInr}.`);
      setPayOpen(false);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReconcile = async (id: string) => {
    try {
      await authedFetch(`/api/v3/admin/payments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ reconciliationStatus: "reconciled" }),
      });
      onToast("Payment marked as reconciled.");
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#092B4C] flex items-center gap-2">
              <BadgeIndianRupee className="w-5 h-5 text-[#00A99D]" />
              Revenue &amp; Financial Administration
            </h2>
            <p className="text-xs text-slate-500">
              Subscriptions, advertisement billing, GST invoices (INR ₹), synthetic payments, refunds &amp; reconciliation.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isFinanceAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setSubOpen(true)}
                  className="inline-flex items-center gap-1 bg-[#E8F4FD] text-[#092B4C] text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Subscription
                </button>
                <button
                  type="button"
                  onClick={() => setPayOpen(true)}
                  className="inline-flex items-center gap-1 bg-[#00A99D] text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Record Payment / Refund
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setInvOpen(true)}
              className="inline-flex items-center gap-1 bg-[#0878D1] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Invoice
            </button>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-[11px] text-amber-900 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>Staging Synthetic Ledger:</strong> Live Razorpay / payment gateways are strictly disabled (`livePaymentGatewayEnabled: false`). All amounts are in Indian Rupees (₹).
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["overview", "Revenue Overview", FileSpreadsheet],
            ["subscriptions", `Subscriptions (${subscriptions.length})`, Repeat],
            ["invoices", `Invoices & Ad Billing (${invoices.length})`, Receipt],
            ...(isFinanceAdmin ? [["payments", `Payments & Refunds (${payments.length})`, CreditCard]] : []),
          ].map(([key, label, Icon]: any) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                tab === key ? "bg-[#092B4C] text-white" : "bg-[#F3F8FC] text-[#092B4C]"
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-[#7CE8DF]" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-[#D6E7F3] rounded-2xl p-8 text-center text-xs font-bold text-slate-500">
          Loading financial ledger...
        </div>
      ) : tab === "overview" && kpis ? (
        <div className="space-y-4">
          <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-[#092B4C]">Date Range:</span>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="px-2.5 py-1.5 border border-[#D6E7F3] rounded-lg" />
              <span>to</span>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="px-2.5 py-1.5 border border-[#D6E7F3] rounded-lg" />
            </div>
            <button
              type="button"
              onClick={() => onToast("CSV export endpoint ready at /api/v3/admin/revenue?format=csv")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F4FD] text-[#0878D1] font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Report (CSV)
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              ["Total Billed", `₹${kpis.totalBilledInr.toLocaleString("en-IN")}`, "text-[#092B4C]"],
              ["Gross Payments Received", `₹${(kpis.grossPaymentsReceivedInr ?? kpis.paymentsReceivedInr).toLocaleString("en-IN")}`, "text-[#00A99D]"],
              ["Refunds Issued", `₹${(kpis.refundsIssuedInr ?? 0).toLocaleString("en-IN")}`, "text-rose-700"],
              ["Net Collections", `₹${(kpis.netCollectionsInr ?? kpis.paymentsReceivedInr).toLocaleString("en-IN")}`, "text-[#0878D1]"],
              ["Outstanding Balance", `₹${kpis.outstandingBalanceInr.toLocaleString("en-IN")}`, "text-amber-700"],
              ["Active Subscriptions", String(kpis.activeSubscriptions), "text-[#092B4C]"],
            ].map(([lbl, val, cls]) => (
              <div key={lbl} className="bg-white border border-[#D6E7F3] rounded-2xl p-4 shadow-xs">
                <div className="text-[11px] font-bold text-slate-500 uppercase">{lbl}</div>
                <div className={`text-xl sm:text-2xl font-black mt-1 ${cls}`}>{val}</div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === "subscriptions" ? (
        <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs divide-y divide-[#E8F1F8]">
          {subscriptions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No subscriptions yet.</div>
          ) : (
            subscriptions.map((s) => (
              <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#092B4C]">{s.providerName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#E8F4FD] text-[#0878D1] text-[10px] font-extrabold uppercase">{s.tier}</span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#00A99D] text-[10px] font-extrabold uppercase">{s.status}</span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    ₹{s.monthlyFeeInr}/month • {s.startDate} → {s.endDate}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === "invoices" ? (
        <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs divide-y divide-[#E8F1F8]">
          {invoices.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No invoices created yet.</div>
          ) : (
            invoices.map((inv) => (
              <div key={inv.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#092B4C]">{inv.invoiceNumber}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">{inv.category.replace(/_/g, " ")}</span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#00A99D] text-[10px] font-extrabold uppercase">{inv.status}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {inv.entityName} • {inv.billingPeriod} • Total: <strong>₹{inv.totalInr}</strong> (Balance: ₹{inv.balanceInr})
                  </div>
                </div>
                {isFinanceAdmin && inv.status === "draft" && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleInvoiceAction(inv.id, "cancel")} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer">
                      Cancel
                    </button>
                    <button type="button" onClick={() => handleInvoiceAction(inv.id, "issue")} className="px-3 py-1.5 rounded-xl bg-[#0878D1] text-white text-xs font-bold cursor-pointer">
                      Issue Invoice
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs divide-y divide-[#E8F1F8]">
          {payments.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No synthetic payment transactions recorded yet.</div>
          ) : (
            payments.map((p) => (
              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#092B4C]">{p.invoiceNumber}</span>
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0878D1] text-[10px] font-extrabold uppercase">{p.transactionType}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-extrabold uppercase">{p.reconciliationStatus}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    ₹{p.amountInr} via {p.paymentMethod} • Ref: <code>{p.paymentRef}</code>
                  </div>
                </div>
                {p.reconciliationStatus !== "reconciled" && (
                  <button
                    type="button"
                    onClick={() => handleReconcile(p.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#00A99D] text-white text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Reconcile
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Create Subscription Modal */}
      {subOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateSub} className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Create Provider Subscription</h3>
              <button type="button" onClick={() => setSubOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <input required placeholder="Provider ID *" value={subForm.providerId} onChange={(e) => setSubForm({ ...subForm, providerId: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <input required placeholder="Provider Name *" value={subForm.providerName} onChange={(e) => setSubForm({ ...subForm, providerName: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <select value={subForm.tier} onChange={(e) => setSubForm({ ...subForm, tier: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white">
                <option value="free">Free (₹{SUBSCRIPTION_TIER_PRICING_INR.free}/mo)</option>
                <option value="growth">Growth (₹{SUBSCRIPTION_TIER_PRICING_INR.growth}/mo)</option>
                <option value="enterprise">Enterprise (₹{SUBSCRIPTION_TIER_PRICING_INR.enterprise}/mo)</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSubOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">Create</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Create Invoice Modal */}
      {invOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateInv} className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Create Draft Invoice (INR ₹)</h3>
              <button type="button" onClick={() => setInvOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <select value={invForm.category} onChange={(e) => setInvForm({ ...invForm, category: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white">
                <option value="advertisement">Advertisement Billing</option>
                <option value="featured_listing">Featured Provider Promotion</option>
                <option value="subscription">Provider Subscription</option>
              </select>
              <input required placeholder="Provider / Sponsor Name *" value={invForm.entityName} onChange={(e) => setInvForm({ ...invForm, entityName: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <input required placeholder="Line Item Description *" value={invForm.description} onChange={(e) => setInvForm({ ...invForm, description: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <input required type="number" min="1" placeholder="Amount (INR ₹ before tax)" value={invForm.unitPriceInr} onChange={(e) => setInvForm({ ...invForm, unitPriceInr: Number(e.target.value) })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <select value={invForm.taxRatePct} onChange={(e) => setInvForm({ ...invForm, taxRatePct: Number(e.target.value) })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white">
                <option value={0}>0% GST (Exempt Healthcare/Education)</option>
                <option value={5}>5% GST</option>
                <option value={12}>12% GST</option>
                <option value={18}>18% GST (Advertising / SaaS)</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setInvOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">Create Draft</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Record Synthetic Payment / Refund Modal */}
      {payOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Record Synthetic Transaction</h3>
              <button type="button" onClick={() => setPayOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <select value={payForm.invoiceId} onChange={(e) => setPayForm({ ...payForm, invoiceId: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white">
                {invoices.filter((i) => i.status === "issued").map((i) => (
                  <option key={i.id} value={i.id}>{i.invoiceNumber} — {i.entityName} (Bal: ₹{i.balanceInr})</option>
                ))}
              </select>
              <select value={payForm.transactionType} onChange={(e) => setPayForm({ ...payForm, transactionType: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white">
                <option value="payment">Synthetic Payment</option>
                <option value="refund">Refund Record</option>
                <option value="adjustment">Billing Adjustment</option>
              </select>
              <input required type="number" min="1" value={payForm.amountInr} onChange={(e) => setPayForm({ ...payForm, amountInr: Number(e.target.value) })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <input placeholder="Reason / Note" value={payForm.reason} onChange={(e) => setPayForm({ ...payForm, reason: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPayOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#00A99D] text-white font-bold">Record</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
