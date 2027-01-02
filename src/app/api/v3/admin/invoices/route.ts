import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";
import { calculateInvoiceTotals } from "@/lib/v3BatchFSchema";

export async function GET(req: NextRequest) {
  try {
    await verifyAdminRequest(req, ["super_admin", "platform_admin", "ads_manager"]);
    const db = getAdminDb();
    const status = req.nextUrl.searchParams.get("status") || "ALL";

    const snap = await db.collection("invoices").orderBy("createdAt", "desc").limit(150).get();
    let invoices = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        invoiceNumber: data.invoiceNumber || d.id,
        category: data.category || "subscription",
        entityName: data.entityName || "",
        entityId: data.entityId || "",
        campaignId: data.campaignId || "",
        billingPeriod: data.billingPeriod || "",
        lineItems: Array.isArray(data.lineItems) ? data.lineItems : [],
        subtotalInr: Number(data.subtotalInr || 0),
        taxRatePct: Number(data.taxRatePct || 18),
        taxAmountInr: Number(data.taxAmountInr || 0),
        totalInr: Number(data.totalInr || 0),
        paidInr: Number(data.paidInr || 0),
        balanceInr: Number(data.balanceInr || 0),
        status: data.status || "draft",
        history: Array.isArray(data.history) ? data.history : [],
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      };
    });

    if (status !== "ALL") {
      invoices = invoices.filter((i) => i.status === status);
    }

    return NextResponse.json({ invoices });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load invoices." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin", "ads_manager"]);
    const body = await req.json();
    const db = getAdminDb();

    const category = ["subscription", "advertisement", "featured_listing"].includes(body.category)
      ? body.category
      : "advertisement";
    const entityName = String(body.entityName || "").trim();
    const entityId = String(body.entityId || "").trim();
    const campaignId = String(body.campaignId || "").trim();
    const billingPeriod = String(body.billingPeriod || "Jan 2027").trim();
    const rawItems = Array.isArray(body.lineItems) ? body.lineItems : [];

    if (!entityName || rawItems.length === 0) {
      return NextResponse.json(
        { error: "entityName and at least one line item are required." },
        { status: 400 }
      );
    }

    // Server-side authoritative calculation (supports service-specific taxRatePct e.g. 0%, 5%, 12%, 18%)
    const taxRatePct = body.taxRatePct !== undefined ? Math.max(0, Math.min(28, Number(body.taxRatePct))) : 18;
    const calc = calculateInvoiceTotals(rawItems, taxRatePct);
    const id = `inv-${Date.now().toString(36)}`;
    let invoiceNumber = `INV-DEH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const dupCheck = await db.collection("invoices").where("invoiceNumber", "==", invoiceNumber).limit(1).get();
    if (!dupCheck.empty) {
      invoiceNumber = `INV-DEH-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
    }
    const nowIso = new Date().toISOString();

    await db.collection("invoices").doc(id).set({
      invoiceNumber,
      category,
      entityName,
      entityId,
      campaignId,
      billingPeriod,
      lineItems: calc.lineItems,
      subtotalInr: calc.subtotalInr,
      taxRatePct: calc.taxRatePct,
      taxAmountInr: calc.taxAmountInr,
      totalInr: calc.totalInr,
      paidInr: 0,
      balanceInr: calc.totalInr,
      status: "draft",
      history: [
        {
          action: "CREATED_DRAFT",
          actorEmail: ctx.email,
          note: `Draft invoice created (Total ₹${calc.totalInr})`,
          at: nowIso,
        },
      ],
      createdBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_INVOICE",
      targetType: "invoices",
      targetId: id,
      reason: `Created ${category} invoice ${invoiceNumber} for ${entityName}`,
      metadata: { invoiceNumber, totalInr: calc.totalInr, campaignId },
    });

    return NextResponse.json(
      { id, invoiceNumber, ...calc, status: "draft" },
      { status: 201 }
    );
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create invoice." }, { status: 500 });
  }
}
