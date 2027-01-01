import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyAdminRequest } from "@/lib/v3AdminServer";

export async function GET(req: NextRequest) {
  try {
    const ctx = await verifyAdminRequest(req);
    return NextResponse.json({
      uid: ctx.uid,
      email: ctx.email,
      role: ctx.role,
      assignedDistricts: ctx.assignedDistricts,
      assignedHospitalIds: ctx.assignedHospitalIds,
      projectId: ctx.projectId,
    });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Server authentication check failed." }, { status: 500 });
  }
}
