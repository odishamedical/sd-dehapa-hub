import { V3Hospital, V3HospitalLeader } from "@/data/v3Catalog";

export function mapFirestoreDocToV3Hospital(id: string, data: any): V3Hospital {
  const leadership: V3HospitalLeader[] | undefined = Array.isArray(data.leadership)
    ? data.leadership
        .filter((l: any) => l && l.name && l.role)
        .map((l: any) => ({
          role: String(l.role),
          name: String(l.name),
          creds: String(l.creds || l.qualification || ""),
          photo: l.photo || undefined,
          doctorId: l.doctorId || undefined,
        }))
    : undefined;

  const depts: string[] | undefined = Array.isArray(data.departments)
    ? data.departments.map((x: any) => String(x))
    : undefined;

  return {
    slug: data.customSlug || data.slug || id,
    name: data.name || data.clinicName || "Healthcare Center",
    shortName: data.shortName || data.name || data.clinicName || "Healthcare Center",
    type: (data.subCategory as V3Hospital["type"]) || "Corporate Hospital",
    city: data.city || "Odisha",
    district: data.district || data.city || "Odisha",
    state: data.state || "Odisha",
    address: data.address || `${data.city || "Odisha"}, India`,
    image: data.image || "/v3/hospitals-directory-hero.jpg",
    beds: data.totalBeds ? `${data.totalBeds} Beds` : "Multispeciality",
    deptCountLabel: depts?.length ? `${depts.length}+ Depts` : "Multi-Dept",
    doctorCountLabel: "Verified Team",
    about: data.about || "Registered hospital partner on DEHAPA.",
    highlights:
      Array.isArray(data.facilities) && data.facilities.length > 0
        ? data.facilities.slice(0, 6)
        : ["In-Person OPD", "Helpdesk Support"],
    leadership,
    departments: depts,
  };
}

export async function fetchLiveHospitalAndDoctors(
  slug: string,
  knownHospitalName?: string
): Promise<{ liveHospital: V3Hospital | null; liveDoctors: any[] }> {
  try {
    const { collection, getDocs, query: fsQuery } = await import("firebase/firestore");
    const { db } = await import("@/lib/firebase");
    const snap = await getDocs(fsQuery(collection(db, "directory")));

    let liveHospital: V3Hospital | null = null;
    const liveDoctors: any[] = [];
    const slugLower = slug.toLowerCase();

    snap.docs.forEach((d) => {
      const data: any = d.data();
      const cat = (data.category || "").toLowerCase();
      const role = (data.role || "").toLowerCase();
      const isLive =
        (data.publicationStatus === "published" ||
          (data.publicationStatus === undefined && data.isPublished === true)) &&
        data.isPublic !== false &&
        data.adminLocked !== true &&
        data.isDeleted !== true;
      if (!isLive) return;

      const isHosp =
        ["hospital", "clinic", "nursing home", "maternity", "health center"].includes(cat) ||
        ["hospital", "clinic"].includes(role);

      if (isHosp) {
        const docSlug = (data.customSlug || data.slug || d.id || "").toLowerCase();
        if (d.id === slug || docSlug === slugLower) {
          liveHospital = mapFirestoreDocToV3Hospital(d.id, data);
        }
        return;
      }

      const isDoc =
        cat === "doctor" ||
        role === "doctor" ||
        cat === "specialist" ||
        Boolean(data.qualification && (data.subCategory || data.department));

      if (isDoc) {
        liveDoctors.push({ ...data, id: d.id });
      }
    });

    const targetNameLower = (
      liveHospital?.name ||
      knownHospitalName ||
      ""
    ).toLowerCase();

    const matchedDoctors = liveDoctors.filter((doc) => {
      if (Array.isArray(doc.hospitalSlugs) && doc.hospitalSlugs.includes(slug)) {
        return true;
      }
      if (doc.hospitalId === slug) return true;
      if (
        Array.isArray(doc.affiliations) &&
        doc.affiliations.some(
          (a: any) =>
            a?.slug === slug ||
            (targetNameLower &&
              a?.entityName?.toLowerCase().includes(targetNameLower.split(",")[0]))
        )
      ) {
        return true;
      }
      return false;
    });

    return { liveHospital, liveDoctors: matchedDoctors };
  } catch {
    return { liveHospital: null, liveDoctors: [] };
  }
}

export function mergeHospitalDoctors(staticDoctors: any[], liveDoctors: any[]): any[] {
  const byId = new Map<string, any>();
  staticDoctors.forEach((d) => byId.set(d.id, d));
  liveDoctors.forEach((d) => byId.set(d.id, d));
  return Array.from(byId.values());
}

export async function fetchAllLiveDoctors(): Promise<any[]> {
  try {
    const { collection, getDocs, query: fsQuery } = await import("firebase/firestore");
    const { db } = await import("@/lib/firebase");
    const snap = await getDocs(fsQuery(collection(db, "directory")));
    const liveDoctors: any[] = [];

    snap.docs.forEach((d) => {
      const data: any = d.data();
      const cat = (data.category || "").toLowerCase();
      const role = (data.role || "").toLowerCase();
      const isLive =
        (data.publicationStatus === "published" ||
          (data.publicationStatus === undefined && data.isPublished === true)) &&
        data.isPublic !== false &&
        data.adminLocked !== true &&
        data.isDeleted !== true;
      if (!isLive) return;

      const isDoc =
        cat === "doctor" ||
        role === "doctor" ||
        cat === "specialist" ||
        Boolean(data.qualification && (data.subCategory || data.department));

      if (isDoc) {
        liveDoctors.push({ ...data, id: d.id });
      }
    });

    return liveDoctors;
  } catch {
    return [];
  }
}
