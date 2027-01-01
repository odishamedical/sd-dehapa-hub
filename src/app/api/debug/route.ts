import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, getAdminDb, verifyAdminRequest } from "@/lib/v3AdminServer";

export async function GET(req: NextRequest) {
  try {
    if (process.env.DEHAPA_ALLOW_DEBUG_ROUTES !== "true") {
      return NextResponse.json(
        { error: "Forbidden: Debug endpoint is disabled." },
        { status: 403 }
      );
    }
    await verifyAdminRequest(req, ["super_admin"]);
    const db = getAdminDb();
    const snap = await db.collection("directory").limit(10).get();
    const results: { name: any; images: any }[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      if (data.rawImages && data.rawImages.length > 0) {
        results.push({ name: data.name, images: data.rawImages });
      }
    }
    return NextResponse.json({ success: true, results });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: err.message || "Failed" }, { status: 500 });
  }
}
