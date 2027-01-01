import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifySignedInUser,
  writeAuditEvent,
} from "@/lib/v3AdminServer";

async function authorizePrivateProfileAccess(
  providerId: string,
  user: { uid: string; email: string; emailVerified: boolean },
  mode: "read" | "write"
): Promise<{ authorized: boolean; isFinance: boolean }> {
  const db = getAdminDb();
  const [dirSnap, adminSnap] = await Promise.all([
    db.collection("directory").doc(providerId).get(),
    db.collection("admin_users").doc(user.uid).get(),
  ]);

  const adminData = adminSnap.exists ? (adminSnap.data() as any) : null;
  const isFinance =
    Boolean(adminData?.active !== false) &&
    (adminData?.role === "finance_officer" || adminData?.canAccessProviderPayouts === true);

  if (mode === "read" && isFinance) {
    return { authorized: true, isFinance: true };
  }

  if (dirSnap.exists) {
    const dirData = dirSnap.data() as any;
    if (dirData.ownerUid && dirData.ownerUid === user.uid) {
      return { authorized: true, isFinance: false };
    }
  }

  return { authorized: false, isFinance: false };
}

export async function GET(req: NextRequest) {
  try {
    const user = await verifySignedInUser(req);
    const providerId = (req.nextUrl.searchParams.get("providerId") || "").trim();
    if (!providerId) {
      return NextResponse.json({ error: "providerId is required." }, { status: 400 });
    }

    const authz = await authorizePrivateProfileAccess(providerId, user, "read");
    if (!authz.authorized) {
      return NextResponse.json(
        { error: "Forbidden: Only verified provider owner or authorized finance officer may access private profile." },
        { status: 403 }
      );
    }

    const db = getAdminDb();
    const snap = await db.collection("provider_private_profiles").doc(providerId).get();

    if (authz.isFinance) {
      await writeAuditEvent({
        actorUid: user.uid,
        actorEmail: user.email,
        actorRole: "finance_officer",
        action: "READ_PROVIDER_PRIVATE_PROFILE",
        targetType: "provider_private_profiles",
        targetId: providerId,
        reason: "Finance/payout reconciliation access",
      });
    }

    if (!snap.exists) {
      return NextResponse.json({ providerId, profile: null });
    }

    const data = snap.data() as any;
    return NextResponse.json({
      providerId,
      profile: {
        accountName: data.accountName || "",
        bankName: data.bankName || "",
        accountNumber: data.accountNumber || "",
        ifscCode: data.ifscCode || "",
        dob: data.dob || "",
        maritalStatus: data.maritalStatus || "",
      },
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load private profile." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await verifySignedInUser(req);
    const body = await req.json();
    const providerId = String(body.providerId || "").trim();
    if (!providerId) {
      return NextResponse.json({ error: "providerId is required." }, { status: 400 });
    }

    const authz = await authorizePrivateProfileAccess(providerId, user, "write");
    if (!authz.authorized) {
      return NextResponse.json(
        { error: "Forbidden: Only verified provider owner may update private profile." },
        { status: 403 }
      );
    }

    const db = getAdminDb();
    // Server-derived ownerUid; ignores any client-supplied ownerUid or role
    const payload = {
      providerId,
      ownerUid: user.uid,
      accountName: String(body.accountName || body.bankAccountName || "").trim(),
      bankName: String(body.bankName || "").trim(),
      accountNumber: String(body.accountNumber || body.bankAccountNumber || "").trim(),
      ifscCode: String(body.ifscCode || body.bankIfscCode || "").trim().toUpperCase(),
      dob: String(body.dob || "").trim(),
      maritalStatus: String(body.maritalStatus || "").trim(),
      updatedByUid: user.uid,
      updatedAt: FieldValue.serverTimestamp(),
    };

    await db.collection("provider_private_profiles").doc(providerId).set(payload, { merge: true });

    await writeAuditEvent({
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: "provider_owner",
      action: "UPDATE_PROVIDER_PRIVATE_PROFILE",
      targetType: "provider_private_profiles",
      targetId: providerId,
      reason: "Provider updated private banking/personal profile",
    });

    return NextResponse.json({ success: true, providerId });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save private profile." }, { status: 500 });
  }
}
