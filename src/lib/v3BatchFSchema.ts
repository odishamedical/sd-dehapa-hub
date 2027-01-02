export type SubscriptionTier = "free" | "growth" | "enterprise";
export type SubscriptionStatus = "active" | "expired" | "cancelled";
export type InvoiceCategory = "subscription" | "advertisement" | "featured_listing";
export type InvoiceStatus = "draft" | "issued" | "paid" | "cancelled";
export type PaymentType = "payment" | "refund" | "adjustment";
export type ReconciliationStatus = "unreconciled" | "reconciled" | "disputed";

export const SUBSCRIPTION_TIER_PRICING_INR: Record<SubscriptionTier, number> = {
  free: 0,
  growth: 1999,
  enterprise: 4999,
};

export interface SubscriptionRecord {
  id: string;
  providerId: string;
  providerName: string;
  tier: SubscriptionTier;
  monthlyFeeInr: number;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  history: { action: string; actorEmail: string; note: string; at: string }[];
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface InvoiceLineItem {
  description: string;
  qty: number;
  unitPriceInr: number;
  amountInr: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  category: InvoiceCategory;
  entityName: string;
  entityId: string;
  campaignId?: string;
  billingPeriod: string;
  lineItems: InvoiceLineItem[];
  subtotalInr: number;
  taxRatePct: number;
  taxAmountInr: number;
  totalInr: number;
  paidInr: number;
  balanceInr: number;
  status: InvoiceStatus;
  history: { action: string; actorEmail: string; note: string; at: string }[];
  createdAt?: string | null;
}

export interface PaymentTransactionRecord {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  transactionType: PaymentType;
  amountInr: number;
  paymentMethod: string;
  paymentRef: string;
  status: "recorded" | "settled" | "failed";
  reconciliationStatus: ReconciliationStatus;
  reason: string;
  recordedBy: string;
  createdAt?: string | null;
}

export function calculateInvoiceTotals(
  rawItems: Array<{ description: string; qty: number; unitPriceInr: number }>,
  taxRatePct = 18
) {
  const lineItems: InvoiceLineItem[] = rawItems.map((item) => {
    const qty = Math.max(1, Number(item.qty || 1));
    const unitPriceInr = Math.max(0, Number(item.unitPriceInr || 0));
    return {
      description: String(item.description || "Service").trim(),
      qty,
      unitPriceInr,
      amountInr: Math.round(qty * unitPriceInr * 100) / 100,
    };
  });
  const subtotalInr = Math.round(lineItems.reduce((acc, i) => acc + i.amountInr, 0) * 100) / 100;
  const taxAmountInr = Math.round(subtotalInr * (taxRatePct / 100) * 100) / 100;
  const totalInr = Math.round((subtotalInr + taxAmountInr) * 100) / 100;
  return { lineItems, subtotalInr, taxRatePct, taxAmountInr, totalInr };
}
