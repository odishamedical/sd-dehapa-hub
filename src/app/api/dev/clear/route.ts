import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, getAdminDb, verifyAdminRequest } from "@/lib/v3AdminServer";

export async function GET(req: NextRequest) {
  try {
    if (process.env.DEHAPA_ALLOW_DEBUG_ROUTES !== "true") {
      return NextResponse.json(
        { error: "Forbidden: Development clear endpoint is disabled." },
        { status: 403 }
      );
    }
    await verifyAdminRequest(req, ["super_admin"]);
    const db = getAdminDb();
    const snapshot = await db
      .collection("consultation_requests")
      .where("status", "==", "pending")
      .get();

    let count = 0;
    for (const d of snapshot.docs) {
      await d.ref.update({ status: "completed" });
      count++;
    }

    return NextResponse.json({ success: true, cleared: count });
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: error.message || "Failed" }, { status: 500 });
  }
}
