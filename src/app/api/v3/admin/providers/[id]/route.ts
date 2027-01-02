import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";
import { V3_PROVIDER_CATEGORIES, normalizeProviderDoc } from "@/lib/v3ProviderSchema";

const VALID_CATEGORIES = new Set<string>(V3_PROVIDER_CATEGORIES);

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
      "verification_officer",
    ]);
    const { id } = await params;
    const db = getAdminDb();

    const docSnap = await db.collection("directory").doc(id).get();
    if (!docSnap.exists) {
      return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    }
    const provider = normalizeProviderDoc(docSnap.id, docSnap.data() as any);

    if (ctx.role === "district_manager" && !ctx.assignedDistricts.includes(provider.district)) {
      return NextResponse.json({ error: "Forbidden: Outside assigned district." }, { status: 403 });
    }

    const histSnap = await db
      .collection("directory")
      .doc(id)
      .collection("history")
      .orderBy("createdAt", "desc")
      .limit(20)
      .get();

    const history = histSnap.docs.map((h) => {
      const d = h.data() as any;
      return {
        id: h.id,
        version: d.version || 1,
        action: d.action || "",
        actorEmail: d.actorEmail || "",
        actorRole: d.actorRole || "",
        reason: d.reason || "",
        createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : null,
      };
    });

    return NextResponse.json({ provider, history });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load provider." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
    ]);
    const { id } = await params;
    const body = await req.json();
    const db = getAdminDb();

    const ref = db.collection("directory").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    }
    const current = normalizeProviderDoc(snap.id, snap.data() as any);

    const nextDistrict = body.district !== undefined ? String(body.district).trim() : current.district;

    if (ctx.role === "district_manager") {
      if (
        !ctx.assignedDistricts.includes(current.district) ||
        !ctx.assignedDistricts.includes(nextDistrict)
      ) {
        return NextResponse.json(
          { error: "Forbidden: District Manager cannot edit or move providers outside assigned districts." },
          { status: 403 }
        );
      }
      if (
        body.credentialStatus === "verified" &&
        current.credentialStatus !== "verified"
      ) {
        return NextResponse.json(
          { error: "Forbidden: District Managers cannot grant verified credential status." },
          { status: 403 }
        );
      }
    }

    const nextCategory = body.category !== undefined ? String(body.category).trim() : current.category;
    if (!VALID_CATEGORIES.has(nextCategory)) {
      return NextResponse.json({ error: `Unsupported category: ${nextCategory}` }, { status: 400 });
    }

    const nextPub = body.publicationStatus ?? current.publicationStatus;
    const nextClaim = body.claimStatus ?? current.claimStatus;
    const nextCred = body.credentialStatus ?? current.credentialStatus;
    const nextVersion = (current.version || 1) + 1;

    const updates: Record<string, any> = {
      name: body.name !== undefined ? String(body.name).trim() : current.name,
      category: nextCategory,
      subCategory: body.subCategory !== undefined ? String(body.subCategory).trim() : current.subCategory,
      primarySpecialty: body.subCategory !== undefined ? String(body.subCategory).trim() : current.subCategory,
      country: body.country !== undefined ? String(body.country).trim() : current.country,
      state: body.state !== undefined ? String(body.state).trim() : current.state,
      district: nextDistrict,
      city: body.city !== undefined ? String(body.city).trim() : current.city,
      locality: body.locality !== undefined ? String(body.locality).trim() : current.locality,
      pin: body.pin !== undefined ? String(body.pin).trim() : current.pin,
      address: body.address !== undefined ? String(body.address).trim() : current.address,
      phone: body.phone !== undefined ? String(body.phone).trim() : current.phone,
      email: body.email !== undefined ? String(body.email).trim() : current.email,
      website: body.website !== undefined ? String(body.website).trim() : current.website,
      opdTimings: body.opdTimings !== undefined ? String(body.opdTimings).trim() : current.opdTimings,
      registrationNumber:
        body.registrationNumber !== undefined
          ? String(body.registrationNumber).trim()
          : current.registrationNumber,
      publicationStatus: nextPub,
      claimStatus: nextClaim,
      credentialStatus: nextCred,
      isClaimed: nextClaim === "claimed",
      verifiedByDoctor: nextCred === "verified",
      verified: nextCred === "verified",
      version: nextVersion,
      updatedBy: ctx.email,
      updatedAt: FieldValue.serverTimestamp(),
    };

    await ref.set(updates, { merge: true });

    const reason = String(body.reason || "Updated provider record");
    await ref.collection("history").add({
      version: nextVersion,
      action: "UPDATE_PROVIDER",
      actorEmail: ctx.email,
      actorRole: ctx.role,
      reason,
      createdAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "UPDATE_PROVIDER",
      targetType: "directory",
      targetId: id,
      reason,
      metadata: { version: nextVersion, district: nextDistrict, publicationStatus: nextPub, credentialStatus: nextCred },
    });

    return NextResponse.json({ ok: true, provider: normalizeProviderDoc(id, { ...current, ...updates }) });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update provider." }, { status: 500 });
  }
}

// Soft Delete ONLY (Super Admin / Platform Admin)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const reason = String(body.reason || "").trim();

    if (!reason) {
      return NextResponse.json({ error: "Soft-delete reason is required." }, { status: 400 });
    }

    const db = getAdminDb();
    const ref = db.collection("directory").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    }
    const current = normalizeProviderDoc(snap.id, snap.data() as any);
    const nextVersion = (current.version || 1) + 1;

    await ref.set(
      {
        isDeleted: true,
        publicationStatus: "archived",
        deletedAt: FieldValue.serverTimestamp(),
        deletedBy: ctx.email,
        deleteReason: reason,
        version: nextVersion,
        updatedBy: ctx.email,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await ref.collection("history").add({
      version: nextVersion,
      action: "SOFT_DELETE_PROVIDER",
      actorEmail: ctx.email,
      actorRole: ctx.role,
      reason,
      createdAt: FieldValue.serverTimestamp(),
    });

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "SOFT_DELETE_PROVIDER",
      targetType: "directory",
      targetId: id,
      reason,
      metadata: { name: current.name, district: current.district },
    });

    return NextResponse.json({ ok: true, id, isDeleted: true });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to soft-delete provider." }, { status: 500 });
  }
}
