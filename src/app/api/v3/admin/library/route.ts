import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  isSyntheticSeedingAllowed,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

const SYNTHETIC_LIBRARY_SEED = [
  {
    id: "lib-book-everyday-health",
    itemType: "book",
    title: "The Everyday Health Guide",
    slug: "everyday-health-guide",
    authorName: "DEHAPA Medical Editorial Board",
    visibility: "show",
    status: "published",
    editorialApproval: "approved",
    seoTitle: "The Everyday Health Guide | DEHAPA Health Library",
    seoDescription: "Comprehensive patient guide covering common conditions and preventive care in India.",
    order: 1,
  },
  {
    id: "lib-book-botany-leaf",
    itemType: "book",
    title: "Botany Beyond the Leaf (Synthetic Test Copy)",
    slug: "botany-beyond-the-leaf",
    authorName: "Dr. Synthetic Botanist",
    visibility: "hide",
    status: "draft",
    editorialApproval: "changes_requested",
    seoTitle: "Botany Beyond the Leaf | Pending Author Approval",
    seoDescription: "Hidden pending author chapter revisions.",
    order: 2,
  },
  {
    id: "lib-cond-diabetes",
    itemType: "condition",
    title: "A–Z Condition: Type 2 Diabetes",
    slug: "diabetes",
    authorName: "DEHAPA Medical Board",
    visibility: "show",
    status: "published",
    editorialApproval: "approved",
    seoTitle: "Type 2 Diabetes Guide: Symptoms, Diet & Red Flags | DEHAPA",
    seoDescription: "Patient-friendly diabetes management guide localized for Indian diets and BSKY/GJAY coverage.",
    order: 3,
  },
];

function serializeTs(val: any): string | null {
  if (!val) return null;
  if (typeof val?.toDate === "function") return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return null;
}

export async function GET(req: NextRequest) {
  try {
    await verifyAdminRequest(req, ["super_admin", "platform_admin", "content_editor"]);
    const db = getAdminDb();
    const itemType = req.nextUrl.searchParams.get("itemType") || "ALL";
    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

    const snap = await db.collection("health_library_items").orderBy("order", "asc").get();
    let items = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        itemType: data.itemType || "book",
        title: data.title || "",
        slug: data.slug || "",
        parentBookSlug: data.parentBookSlug || "",
        authorName: data.authorName || "",
        visibility: data.visibility || "show",
        status: data.status || "draft",
        editorialApproval: data.editorialApproval || "pending",
        seoTitle: data.seoTitle || "",
        seoDescription: data.seoDescription || "",
        order: data.order || 1,
        version: data.version || 1,
        updatedBy: data.updatedBy || "",
        updatedAt: serializeTs(data.updatedAt),
      };
    });

    if (itemType !== "ALL") {
      items = items.filter((i) => i.itemType === itemType);
    }
    if (q) {
      items = items.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.slug.toLowerCase().includes(q) ||
          i.authorName.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({ items });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load Health Library items." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "content_editor",
    ]);
    const body = await req.json();

    if (body.seedSynthetic && !isSyntheticSeedingAllowed(ctx.projectId)) {
      return NextResponse.json(
        { error: "Synthetic Health Library seeding is strictly disabled in production." },
        { status: 403 }
      );
    }

    const db = getAdminDb();

    if (body.seedSynthetic) {
      const batch = db.batch();
      for (const item of SYNTHETIC_LIBRARY_SEED) {
        batch.set(
          db.collection("health_library_items").doc(item.id),
          {
            ...item,
            version: 1,
            updatedBy: ctx.email,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      }
      await batch.commit();
      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "SEED_HEALTH_LIBRARY",
        targetType: "health_library_items",
        targetId: "synthetic-seed",
        reason: "Seeded synthetic Health Library books and A-Z conditions in staging",
      });
      return NextResponse.json({ seeded: SYNTHETIC_LIBRARY_SEED.length }, { status: 201 });
    }

    const title = String(body.title || "").trim();
    const itemType = ["book", "chapter", "condition"].includes(body.itemType)
      ? body.itemType
      : "book";
    const slug = String(
      body.slug ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
    ).trim();

    if (!title || !slug) {
      return NextResponse.json({ error: "Title and slug are required." }, { status: 400 });
    }

    const id = `lib-${itemType}-${Date.now().toString(36)}`;
    await db.collection("health_library_items").doc(id).set({
      itemType,
      title,
      slug,
      parentBookSlug: String(body.parentBookSlug || "").trim(),
      authorName: String(body.authorName || "DEHAPA Medical Board").trim(),
      visibility: body.visibility === "hide" ? "hide" : "show",
      status: body.status === "published" ? "published" : "draft",
      editorialApproval: ["pending", "approved", "changes_requested"].includes(
        body.editorialApproval
      )
        ? body.editorialApproval
        : "pending",
      seoTitle: String(body.seoTitle || title).trim(),
      seoDescription: String(body.seoDescription || "").trim(),
      order: Number(body.order || 10),
      version: 1,
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "CREATE_LIBRARY_ITEM",
      targetType: "health_library_items",
      targetId: id,
      reason: `Created ${itemType}: ${title}`,
      metadata: { slug, status: body.status || "draft" },
    });

    return NextResponse.json({ id }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create Health Library item." }, { status: 500 });
  }
}
