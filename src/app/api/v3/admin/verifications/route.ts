import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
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
      .collection("credential_verifications")
      .orderBy("createdAt", "desc")
      .limit(200)
      .get();

    let verifications = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        providerId: data.providerId || "",
        providerName: data.providerName || "",
        professionalCategory: data.professionalCategory || "",
        registrationNumber: data.registrationNumber || "",
        issuingCouncil: data.issuingCouncil || "",
        verificationSource: data.verificationSource || data.issuingCouncil || "",
        evidenceRef: data.evidenceRef || "",
        district: data.district || "",
        city: data.city || "",
        status: data.status || "pending_review",
        reviewerUid: data.reviewerUid || null,
        reviewerEmail: data.reviewerEmail || null,
        reviewedAt: serializeTs(data.reviewedAt),
        reviewNote: data.reviewNote || null,
        history: Array.isArray(data.history) ? data.history : [],
        createdAt: serializeTs(data.createdAt),
      };
    });

    if (status !== "ALL") {
      verifications = verifications.filter((v) => v.status === status);
    }
    if (district !== "ALL") {
      verifications = verifications.filter(
        (v) => v.district.toLowerCase() === district.toLowerCase()
      );
    }
    if (q) {
      verifications = verifications.filter(
        (v) =>
          v.providerName.toLowerCase().includes(q) ||
          v.registrationNumber.toLowerCase().includes(q) ||
          v.issuingCouncil.toLowerCase().includes(q) ||
          v.district.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({ verifications });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to load credential verifications." },
      { status: 500 }
    );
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
    const professionalCategory = String(
      body.professionalCategory || "Allopathy / NMC"
    ).trim();
    const registrationNumber = String(body.registrationNumber || "").trim();
    const issuingCouncil = String(
      body.issuingCouncil || "Odisha Council of Medical Registration"
    ).trim();
    const verificationSource = String(
      body.verificationSource || issuingCouncil || ""
    ).trim();
    const evidenceRef = String(body.evidenceRef || "").trim();

    if (!providerId || !registrationNumber || !verificationSource || !evidenceRef) {
      return NextResponse.json(
        {
          error:
            "providerId, registrationNumber, verificationSource, and evidenceRef are required to queue credential verification.",
        },
        { status: 400 }
      );
    }

    const provRef = db.collection("directory").doc(providerId);
    const provSnap = await provRef.get();
    if (!provSnap.exists) {
      return NextResponse.json(
        { error: "Target provider not found in directory." },
        { status: 404 }
      );
    }
    const prov = provSnap.data() as any;

    const verId = `ver-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();

    await db.collection("credential_verifications").doc(verId).set({
      providerId,
      providerName: prov.name || providerId,
      professionalCategory,
      registrationNumber,
      issuingCouncil,
      verificationSource,
      evidenceRef,
      district: prov.district || "",
      city: prov.city || "",
      status: "pending_review",
      reviewerUid: null,
      reviewerEmail: null,
      reviewedAt: null,
      reviewNote: null,
      history: [
        {
          action: "SUBMITTED_FOR_REVIEW",
          actorEmail: ctx.email,
          note: `Registration ${registrationNumber} (${issuingCouncil}) queued`,
          at: nowIso,
        },
      ],
      createdBy: ctx.email,
      createdAt: FieldValue.serverTimestamp(),
    });

    await provRef.set(
      {
        credentialStatus: "pending_review",
        updatedBy: ctx.email,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "SUBMIT_CREDENTIAL_VERIFICATION",
      targetType: "credential_verifications",
      targetId: verId,
      reason: `Queued credential verification for ${prov.name || providerId}`,
      metadata: { providerId, registrationNumber, professionalCategory },
    });

    return NextResponse.json({ id: verId, status: "pending_review" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to create credential verification case." },
      { status: 500 }
    );
  }
}
