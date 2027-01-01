import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, getAdminDb, verifyAdminRequest } from "@/lib/v3AdminServer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    if (process.env.DEHAPA_ALLOW_DEBUG_ROUTES !== "true") {
      return NextResponse.json(
        { error: "Forbidden: Debug roles endpoint is disabled." },
        { status: 403 }
      );
    }
    await verifyAdminRequest(req, ["super_admin"]);
    const db = getAdminDb();
    const [appsSnap, usersSnap] = await Promise.all([
      db.collection("doctor_applications").limit(50).get(),
      db.collection("users").limit(50).get(),
    ]);
    const apps = appsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const users = usersSnap.docs.map((d) => ({
      id: d.id,
      email: d.data().email,
      role: d.data().role,
    }));

    return NextResponse.json({ apps, users });
  } catch (error: any) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: error.message || "Failed" }, { status: 500 });
  }
}
