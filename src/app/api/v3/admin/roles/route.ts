import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminAuth,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";
import { V3_ADMIN_ROLES, V3AdminRole } from "@/lib/v3AdminRoles";

const VALID_ROLES = new Set<string>(V3_ADMIN_ROLES.map((r) => r.id));

export async function GET(req: NextRequest) {
  try {
    await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const db = getAdminDb();

    const snap = await db.collection("admin_users").orderBy("updatedAt", "desc").get();
    const users = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        uid: d.id,
        email: data.email || "",
        displayName: data.displayName || "",
        role: data.role || "none",
        assignedDistricts: Array.isArray(data.assignedDistricts) ? data.assignedDistricts : [],
        updatedBy: data.updatedBy || "",
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : null,
      };
    });

    return NextResponse.json({ users });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to fetch admin users." }, { status: 500 });
  }
}

// Strictly Super Admin ONLY
export async function POST(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req, ["super_admin"]);
    const body = await req.json();

    const email = String(body.email || "").trim().toLowerCase();
    const targetRole = String(body.role || "").trim() as V3AdminRole | "revoke";
    const reason = String(body.reason || "").trim();
    const assignedDistricts: string[] = Array.isArray(body.assignedDistricts)
      ? body.assignedDistricts.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];
    const assignedHospitalIds: string[] = Array.isArray(body.assignedHospitalIds)
      ? body.assignedHospitalIds.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];

    if (!email) {
      return NextResponse.json({ error: "Target user email is required." }, { status: 400 });
    }
    if (!reason) {
      return NextResponse.json({ error: "Audit reason is required for role changes." }, { status: 400 });
    }
    if (targetRole !== "revoke" && !VALID_ROLES.has(targetRole)) {
      return NextResponse.json({ error: "Invalid role specified." }, { status: 400 });
    }
    if (targetRole === "district_manager" && assignedDistricts.length === 0) {
      return NextResponse.json(
        { error: "At least one assigned district is required for District Manager." },
        { status: 400 }
      );
    }
    if (targetRole === "hospital_manager" && assignedHospitalIds.length === 0) {
      return NextResponse.json(
        { error: "At least one assigned hospitalId is required for Hospital Manager." },
        { status: 400 }
      );
    }

    const adminAuth = getAdminAuth();
    const db = getAdminDb();

    let userRecord;
    try {
      userRecord = await adminAuth.getUserByEmail(email);
    } catch {
      return NextResponse.json(
        { error: `No Firebase Auth user found with email '${email}' in staging project.` },
        { status: 404 }
      );
    }

    if (targetRole === "revoke") {
      await adminAuth.setCustomUserClaims(userRecord.uid, {
        role: null,
        assignedDistricts: [],
        assignedHospitalIds: [],
      });
      await adminAuth.revokeRefreshTokens(userRecord.uid);
      await db.collection("admin_users").doc(userRecord.uid).delete();

      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: "REVOKE_ADMIN_ROLE",
        targetType: "admin_users",
        targetId: userRecord.uid,
        reason,
        metadata: { targetEmail: email },
      });

      return NextResponse.json({ ok: true, uid: userRecord.uid, role: "revoked" });
    }

    await adminAuth.setCustomUserClaims(userRecord.uid, {
      role: targetRole,
      assignedDistricts: targetRole === "district_manager" ? assignedDistricts : [],
      assignedHospitalIds: targetRole === "hospital_manager" ? assignedHospitalIds : [],
    });

    await db
      .collection("admin_users")
      .doc(userRecord.uid)
      .set(
        {
          uid: userRecord.uid,
          email: userRecord.email || email,
          displayName: userRecord.displayName || email.split("@")[0],
          role: targetRole,
          assignedDistricts: targetRole === "district_manager" ? assignedDistricts : [],
          assignedHospitalIds: targetRole === "hospital_manager" ? assignedHospitalIds : [],
          updatedBy: ctx.email,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

    await writeAuditEvent({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      actorRole: ctx.role,
      action: "ASSIGN_ADMIN_ROLE",
      targetType: "admin_users",
      targetId: userRecord.uid,
      reason,
      metadata: {
        targetEmail: email,
        assignedRole: targetRole,
        assignedDistricts: targetRole === "district_manager" ? assignedDistricts : [],
      },
    });

    return NextResponse.json({
      ok: true,
      uid: userRecord.uid,
      email: userRecord.email || email,
      role: targetRole,
      assignedDistricts,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Role assignment failed." }, { status: 500 });
  }
}
