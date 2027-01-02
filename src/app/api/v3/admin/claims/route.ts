import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminAuth,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

function serializeTs(val: any): string | null {
  if (!val) return null;
  if (typeof val?.toDate === "function") return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return null;
}

export async function GET(req: NextRequest) {
  try {
    await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "verification_officer",
    ]);
    const db = getAdminDb();

    const status = req.nextUrl.searchParams.get("status") || "ALL";
    const district = req.nextUrl.searchParams.get("district") || "ALL";
    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

    const snap = await db
      .collection("profile_claims")
      .orderBy("createdAt", "desc")
      .limit(200)
      .get();

    let claims = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        providerId: data.providerId || "",
        providerName: data.providerName || "",
        providerCategory: data.providerCategory || "",
        district: data.district || "",
        city: data.city || "",
        applicantUid: data.applicantUid || "",
        applicantName: data.applicantName || "",
        applicantEmail: data.applicantEmail || "",
        applicantPhone: data.applicantPhone || "",
        relationship: data.relationship || "Owner",
        evidenceSummary: data.evidenceSummary || "",
        evidenceDocRef: data.evidenceDocRef || "",
        status: data.status || "pending",
        reviewerUid: data.reviewerUid || null,
        reviewerEmail: data.reviewerEmail || null,
        reviewedAt: serializeTs(data.reviewedAt),
        reviewNote: data.reviewNote || null,
        history: Array.isArray(data.history) ? data.history : [],
        createdAt: serializeTs(data.createdAt),
      };
    });

    if (status !== "ALL") {
      claims = claims.filter((c) => c.status === status);
    }
    if (district !== "ALL") {
      claims = claims.filter((c) => c.district.toLowerCase() === district.toLowerCase());
    }
    if (q) {
      claims = claims.filter(
        (c) =>
          c.providerName.toLowerCase().includes(q) ||
          c.applicantName.toLowerCase().includes(q) ||
          c.applicantEmail.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({ claims });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load profile claims." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "verification_officer",
    ]);
    const body = await req.json();
    const db = getAdminDb();

    const providerId = String(body.providerId || "").trim();
    const applicantName = String(body.applicantName || "").trim();
    const applicantEmail = String(body.applicantEmail || "").trim().toLowerCase();
    const applicantPhone = String(body.applicantPhone || "").trim();
    const applicantUid = String(body.applicantUid || "").trim();
    const relationship = String(body.relationship || "Authorized Representative").trim();
    const evidenceSummary = String(body.evidenceSummary || "").trim();
    const evidenceDocRef = String(body.evidenceDocRef || "").trim();

    if (!providerId || !applicantName || !applicantEmail || !applicantUid) {
      return NextResponse.json(
        {
          error:
            "providerId, authenticated applicantUid, applicantName, and applicantEmail are required.",
        },
        { status: 400 }
      );
    }

    // Verify claimant has a real authenticated Firebase Auth account matching applicantEmail
    let authUser;
    try {
      authUser = await getAdminAuth().getUser(applicantUid);
    } catch {
      return NextResponse.json(
        { error: "Rejected: Claimant applicantUid is not an authenticated Firebase user." },
        { status: 400 }
      );
    }
    if (authUser.email && authUser.email.toLowerCase() !== applicantEmail) {
      return NextResponse.json(
        {
          error:
            "Rejected: Claimant applicantEmail does not match the authenticated Firebase user record.",
        },
        { status: 400 }
      );
    }

    const provRef = db.collection("directory").doc(providerId);
    const provSnap = await provRef.get();
    if (!provSnap.exists) {
      return NextResponse.json({ error: "Target provider not found in directory." }, { status: 404 });
    }
    const prov = provSnap.data() as any;

    if (prov.isClaimed || prov.claimStatus === "claimed" || Boolean(prov.ownerUid)) {
      return NextResponse.json(
        {
          error:
            "Conflict: Provider already has an active owner. Existing ownership cannot be replaced without a separate ownership transfer workflow.",
        },
        { status: 409 }
      );
    }

    const claimId = `claim-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();

    await db.collection("profile_claims").doc(claimId).set({
      providerId,
      providerName: prov.name || providerId,
      providerCategory: prov.category || "Doctor",
      district: prov.district || "",
      city: prov.city || "",
      applicantUid,
      applicantName,
      applicantEmail,
      applicantPhone,
      relationship,
      evidenceSummary: evidenceSummary || "Synthetic ownership proof submitted for staging review.",
      evidenceDocRef: evidenceDocRef || "staging-vault://synthetic-claim-proof.pdf",
      status: "pending",
      reviewerUid: null,
      reviewerEmail: null,
      reviewedAt: null,
      reviewNote: null,
      history: [
        {
          action: "SUBMITTED",
          actorEmail: ctx.email,
          note: `Claim intake created for ${applicantName}`,
          at: nowIso,
        },
      ],
      createdBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
    });

    if ((prov.claimStatus || "unclaimed") === "unclaimed" && !prov.isClaimed) {
      await provRef.set(
        {
          claimStatus: "pending",
          updatedBy: ctx.email,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "SUBMIT_PROFILE_CLAIM",
      targetType: "profile_claims",
      targetId: claimId,
      reason: `Claim submitted for ${prov.name || providerId}`,
      metadata: { providerId, applicantEmail },
    });

    return NextResponse.json({ id: claimId, status: "pending" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create profile claim." }, { status: 500 });
  }
}
