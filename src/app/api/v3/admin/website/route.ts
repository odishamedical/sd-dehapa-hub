import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";
import { DEFAULT_WEBSITE_CONFIG } from "@/lib/v3BatchDSchema";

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

    const [draftSnap, pubSnap, histSnap] = await Promise.all([
      db.collection("site_config").doc("v3_homepage_draft").get(),
      db.collection("site_config").doc("v3_homepage_published").get(),
      db.collection("site_config_history").orderBy("createdAt", "desc").limit(15).get(),
    ]);

    const draft = draftSnap.exists
      ? { ...DEFAULT_WEBSITE_CONFIG, ...(draftSnap.data() as any) }
      : DEFAULT_WEBSITE_CONFIG;
    draft.updatedAt = serializeTs(draft.updatedAt);

    const published = pubSnap.exists
      ? { ...DEFAULT_WEBSITE_CONFIG, ...(pubSnap.data() as any) }
      : null;
    if (published) {
      published.publishedAt = serializeTs(published.publishedAt);
    }

    const history = histSnap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        action: data.action || "SAVE_DRAFT",
        version: data.version || 1,
        actorEmail: data.actorEmail || "",
        createdAt: serializeTs(data.createdAt),
      };
    });

    return NextResponse.json({
      draft,
      published,
      history,
      integrationStatus: {
        adminControl: "implemented",
        stagingPreview: "implemented",
        productionPublicSite: "pending",
      },
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load website config." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "content_editor",
    ]);
    const body = await req.json();
    const db = getAdminDb();

    const draftRef = db.collection("site_config").doc("v3_homepage_draft");
    const curSnap = await draftRef.get();
    const curVersion = curSnap.exists ? Number((curSnap.data() as any).version || 1) : 1;
    const nextVersion = curVersion + 1;

    const sections = Array.isArray(body.sections)
      ? body.sections
      : DEFAULT_WEBSITE_CONFIG.sections;
    const navMenus = Array.isArray(body.navMenus)
      ? body.navMenus
      : DEFAULT_WEBSITE_CONFIG.navMenus;
    const seo = body.seo || DEFAULT_WEBSITE_CONFIG.seo;

    const payload = {
      status: "draft",
      version: nextVersion,
      // Enforce design guardrail: Claim This Listing appears ONLY on provider profile pages
      claimButtonPolicy: "profile_page_only",
      sections,
      navMenus,
      seo,
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
    };

    await draftRef.set(payload, { merge: true });
    await db.collection("site_config_history").add({
      action: "SAVE_WEBSITE_DRAFT",
      version: nextVersion,
      snapshot: { sections, navMenus, seo, claimButtonPolicy: "profile_page_only" },
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_WEBSITE_DRAFT",
      targetType: "site_config",
      targetId: "v3_homepage_draft",
      reason: `Saved website control draft v${nextVersion}`,
      metadata: { version: nextVersion, claimButtonPolicy: "profile_page_only" },
    });

    return NextResponse.json({ version: nextVersion, status: "draft" });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save website draft." }, { status: 500 });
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
    const db = getAdminDb();

    if (body.action === "rollback" && body.historyId) {
      const histSnap = await db
        .collection("site_config_history")
        .doc(String(body.historyId))
        .get();
      if (!histSnap.exists) {
        return NextResponse.json({ error: "History snapshot not found." }, { status: 404 });
      }
      const snapData = (histSnap.data() as any).snapshot || {};
      const draftRef = db.collection("site_config").doc("v3_homepage_draft");
      const curSnap = await draftRef.get();
      const nextVersion =
        (curSnap.exists ? Number((curSnap.data() as any).version || 1) : 1) + 1;

      await draftRef.set(
        {
          ...snapData,
          status: "draft",
          version: nextVersion,
          claimButtonPolicy: "profile_page_only",
          updatedBy: ctx.email,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "ROLLBACK_WEBSITE_DRAFT",
        targetType: "site_config",
        targetId: "v3_homepage_draft",
        reason: `Rolled back draft to history ${body.historyId}`,
        metadata: { historyId: body.historyId, version: nextVersion },
      });

      return NextResponse.json({ version: nextVersion, status: "draft" });
    }

    if (body.action === "publish") {
      const draftSnap = await db.collection("site_config").doc("v3_homepage_draft").get();
      const draft = draftSnap.exists
        ? (draftSnap.data() as any)
        : DEFAULT_WEBSITE_CONFIG;

      await db
        .collection("site_config")
        .doc("v3_homepage_published")
        .set(
          {
            ...draft,
            status: "published",
            claimButtonPolicy: "profile_page_only",
            publishedBy: ctx.email,
            publishedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );

      await db.collection("site_config_history").add({
        action: "PUBLISH_WEBSITE_STAGING",
        version: draft.version || 1,
        snapshot: {
          sections: draft.sections,
          navMenus: draft.navMenus,
          seo: draft.seo,
          claimButtonPolicy: "profile_page_only",
        },
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        createdAt: FieldValue.serverTimestamp(),
      });

      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "PUBLISH_WEBSITE_STAGING",
        targetType: "site_config",
        targetId: "v3_homepage_published",
        reason: `Published staging website config v${draft.version || 1}`,
        metadata: { version: draft.version || 1 },
      });

      return NextResponse.json({ status: "published", version: draft.version || 1 });
    }

    return NextResponse.json({ error: "Invalid website action." }, { status: 400 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Website action failed." }, { status: 500 });
  }
}
