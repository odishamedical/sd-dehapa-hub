import { V3Hospital } from "@/data/v3Catalog";

export interface PublicBatchEDoctorSchedule {
  days: string[];
  startTime: string;
  endTime: string;
  roomNo: string;
}

export interface PublicBatchEDoctorAffiliation {
  doctorProviderId: string;
  doctorName: string;
  roleTitle: string;
  schedules: PublicBatchEDoctorSchedule[];
}

export interface PublicBatchEDepartment {
  id: string;
  name: string;
  slug: string;
  headDoctorName: string;
  services: string[];
  doctors: PublicBatchEDoctorAffiliation[];
}

export interface PublicBatchEHospital {
  id: string;
  name: string;
  slug: string;
  district: string;
  city: string;
  serviceAreas: string;
  contactPhone: string;
  facilities: string[];
  branches: any[];
  verificationStatus: "unverified" | "verified";
  departments: PublicBatchEDepartment[];
}

export async function fetchPublishedBatchEHospitals(): Promise<PublicBatchEHospital[]> {
  try {
    const res = await fetch("/api/v3/public/hospitals", { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.hospitals) ? data.hospitals : [];
  } catch {
    return [];
  }
}

export function mapBatchEHospitalToV3(h: PublicBatchEHospital): V3Hospital {
  const doctorCount = h.departments.reduce((acc, d) => acc + d.doctors.length, 0);
  return {
    slug: h.slug || h.id,
    name: h.name,
    shortName: h.name,
    type: "Partner Hospital",
    city: h.city || h.district || "Odisha",
    district: h.district || h.city || "Odisha",
    state: "Odisha",
    address: h.serviceAreas ? `${h.city}, ${h.district} (${h.serviceAreas})` : `${h.city}, ${h.district}`,
    image: "/v3/hospitals-directory-hero.jpg",
    beds: h.branches?.length ? `${h.branches.length + 1} Campus` : "Multispeciality",
    deptCountLabel: `${h.departments.length} Approved Depts`,
    doctorCountLabel: doctorCount > 0 ? `${doctorCount} Affiliated Doctors` : "Verified Team",
    about: `${h.name} serving ${h.serviceAreas || h.city} with approved departments and OPD schedules.`,
    highlights: h.facilities?.length ? h.facilities.slice(0, 3) : ["In-Person OPD", "24x7 Support"],
    facilities: h.facilities || [],
    departments: h.departments.map((d) => d.name),
    phone: h.contactPhone || "",
    verified: h.verificationStatus === "verified",
  };
}
