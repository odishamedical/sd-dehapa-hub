import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, getAdminDb, verifyAdminRequest } from "@/lib/v3AdminServer";

export async function GET(req: NextRequest) {
  try {
    await verifyAdminRequest(req, ["super_admin", "platform_admin"]);
    const db = getAdminDb();

    const snap = await db
      .collection("auditEvents")
      .orderBy("createdAt", "desc")
      .limit(50)
      .get();

    const events = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        actorUid: data.actorUid || "",
        actorEmail: data.actorEmail || "",
        actorRole: data.actorRole || "",
        action: data.action || "",
        targetType: data.targetType || "",
        targetId: data.targetId || "",
        reason: data.reason || "",
        metadata: data.metadata || {},
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      };
    });

    return NextResponse.json({ events });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load audit events." }, { status: 500 });
  }
}
