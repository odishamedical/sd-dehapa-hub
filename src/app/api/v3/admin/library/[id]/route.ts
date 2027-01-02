import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await verifyAdminRequest(req, ["super_admin", "platform_admin", "content_editor"]);
    const { id } = await context.params;
    const db = getAdminDb();

    const histSnap = await db
      .collection("health_library_items")
      .doc(id)
      .collection("history")
      .orderBy("createdAt", "desc")
      .limit(15)
      .get();

    const history = histSnap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        action: data.action || "UPDATE",
        version: data.version || 1,
        actorEmail: data.actorEmail || "",
        snapshot: data.snapshot || {},
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      };
    });

    return NextResponse.json({ history });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load item history." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "content_editor",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const ref = db.collection("health_library_items").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Health Library item not found." }, { status: 404 });
    }
    const cur = snap.data() as any;
    const nextVersion = Number(cur.version || 1) + 1;

    // Save current snapshot before modifying for rollback support
    await ref.collection("history").add({
      action: body.rollbackHistoryId ? "ROLLBACK_SNAPSHOT" : "PRE_UPDATE_SNAPSHOT",
      version: cur.version || 1,
      actorEmail: ctx.email,
      snapshot: {
        title: cur.title,
        visibility: cur.visibility,
        status: cur.status,
        editorialApproval: cur.editorialApproval,
        seoTitle: cur.seoTitle,
        seoDescription: cur.seoDescription,
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    let updates: Record<string, any> = {};
    if (body.rollbackHistoryId) {
      const targetHist = await ref
        .collection("history")
        .doc(String(body.rollbackHistoryId))
        .get();
      if (!targetHist.exists) {
        return NextResponse.json({ error: "Rollback snapshot not found." }, { status: 404 });
      }
      const snapData = (targetHist.data() as any).snapshot || {};
      updates = { ...snapData };
    } else {
      if (body.title !== undefined) updates.title = String(body.title).trim();
      if (body.visibility === "show" || body.visibility === "hide")
        updates.visibility = body.visibility;
      if (body.status === "draft" || body.status === "published")
        updates.status = body.status;
      if (["pending", "approved", "changes_requested"].includes(body.editorialApproval))
        updates.editorialApproval = body.editorialApproval;
      if (body.seoTitle !== undefined) updates.seoTitle = String(body.seoTitle).trim();
      if (body.seoDescription !== undefined)
        updates.seoDescription = String(body.seoDescription).trim();
    }

    await ref.set(
      {
        ...updates,
        version: nextVersion,
        updatedBy: ctx.email,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: body.rollbackHistoryId ? "ROLLBACK_LIBRARY_ITEM" : "UPDATE_LIBRARY_ITEM",
      targetType: "health_library_items",
      targetId: id,
      reason: body.reason || `Updated Health Library item v${nextVersion}`,
      metadata: { version: nextVersion, updates },
    });

    return NextResponse.json({ id, version: nextVersion });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update Health Library item." }, { status: 500 });
  }
}
