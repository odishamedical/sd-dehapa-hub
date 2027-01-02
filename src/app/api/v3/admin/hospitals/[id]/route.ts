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
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
      "hospital_manager",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const ref = db.collection("hospitals").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Hospital not found." }, { status: 404 });
    }
    const cur = snap.data() as any;

    // Ownership & district boundaries
    if (ctx.role === "hospital_manager" && !ctx.assignedHospitalIds.includes(id)) {
      return NextResponse.json(
        { error: "Forbidden: Hospital Manager can only manage assigned hospitals." },
        { status: 403 }
      );
    }
    if (ctx.role === "district_manager" && !ctx.assignedDistricts.includes(cur.district || "")) {
      return NextResponse.json(
        { error: "Forbidden: Hospital is outside your assigned district." },
        { status: 403 }
      );
    }

    // Super Admin / Platform Admin retains exclusive authority over verification & publication
    const isTopAdmin = ["super_admin", "platform_admin"].includes(ctx.role);
    if (!isTopAdmin && body.verificationStatus !== undefined) {
      return NextResponse.json(
        { error: "Forbidden: Only Super Admin / Platform Admin can change hospital verification status." },
        { status: 403 }
      );
    }
    if (ctx.role === "hospital_manager" && body.publicationStatus === "published") {
      return NextResponse.json(
        { error: "Forbidden: Hospital Manager cannot self-publish; Super Admin approval is required." },
        { status: 403 }
      );
    }

    const updates: Record<string, any> = {
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
      version: FieldValue.increment(1),
    };
    for (const k of ["name", "serviceAreas", "contactPhone", "contactEmail", "city"]) {
      if (body[k] !== undefined) updates[k] = String(body[k]).trim();
    }
    if (Array.isArray(body.facilities)) updates.facilities = body.facilities;
    if (Array.isArray(body.branches)) updates.branches = body.branches;
    if (isTopAdmin && ["draft", "published"].includes(body.publicationStatus)) {
      updates.publicationStatus = body.publicationStatus;
    }
    if (isTopAdmin && ["unverified", "verified"].includes(body.verificationStatus)) {
      updates.verificationStatus = body.verificationStatus;
    }

    await ref.set(updates, { merge: true });
    await ref.collection("history").add({
      action: "UPDATE_HOSPITAL",
      actorEmail: ctx.email,
      actorRole: ctx.role,
      changes: updates,
      createdAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_HOSPITAL",
      targetType: "hospitals",
      targetId: id,
      reason: body.reason || `Updated hospital ${cur.name}`,
      metadata: {
        publicationStatus: updates.publicationStatus || cur.publicationStatus || "draft",
        verificationStatus: updates.verificationStatus || cur.verificationStatus || "unverified",
      },
    });

    return NextResponse.json({ id, ok: true });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update hospital." }, { status: 500 });
  }
}
