import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/v3AdminServer";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getAdminDb();
    const [hospSnap, deptSnap, affSnap, schedSnap] = await Promise.all([
      db.collection("hospitals").get(),
      db.collection("hospital_departments").get(),
      db.collection("doctor_affiliations").get(),
      db.collection("opd_schedules").get(),
    ]);

    const publishedHospitals = hospSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as any) }))
      .filter((h) => h.publicationStatus === "published");

    const approvedDepts = deptSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as any) }))
      .filter((d) => d.status === "published" && d.approvalStatus === "approved");

    const approvedAffiliations = affSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as any) }))
      .filter((a) => a.status === "approved");

    const approvedSchedules = schedSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as any) }))
      .filter((s) => s.status === "approved");

    const pages = publishedHospitals.map((h) => ({
      id: h.id,
      name: h.name,
      slug: h.slug || h.id,
      district: h.district,
      city: h.city,
      serviceAreas: h.serviceAreas,
      contactPhone: h.contactPhone,
      facilities: h.facilities || [],
      branches: h.branches || [],
      verificationStatus: h.verificationStatus || "unverified",
      departments: approvedDepts
        .filter((d) => d.hospitalId === h.id)
        .map((d) => ({
          id: d.id,
          name: d.name,
          slug: d.slug,
          headDoctorName: d.headDoctorName,
          services: d.services || [],
          doctors: approvedAffiliations
            .filter((a) => a.hospitalId === h.id && (!a.departmentId || a.departmentId === d.id))
            .map((a) => ({
              doctorProviderId: a.doctorProviderId,
              doctorName: a.doctorName,
              roleTitle: a.roleTitle,
              schedules: approvedSchedules
                .filter((s) => s.hospitalId === h.id && s.doctorProviderId === a.doctorProviderId)
                .map((s) => ({
                  days: s.days,
                  startTime: s.startTime,
                  endTime: s.endTime,
                  roomNo: s.roomNo,
                })),
            })),
        })),
    }));

    return NextResponse.json(
      { hospitals: pages },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json({ hospitals: [] });
  }
}
