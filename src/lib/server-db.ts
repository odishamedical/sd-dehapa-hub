import { getAdminDb } from "@/lib/v3AdminServer";

export interface PublicDirectoryItem {
  id: string;
  type: string;
  name: string;
  subtitle: string;
  location: string;
  rating: number;
  verified: boolean;
  country: string;
  state: string;
  district: string;
  searchableString: string;
  profileImage: string;
  experience: string;
  category: string;
  institution: string;
  institutionSlug: string;
  hospitalSlugs: string[];
  role: string;
  memberRole: string;
  batchYear: string;
  department: string;
  qualification: string;
  whatsappBookingNumber: string;
  opdTimings: string;
  currentHospital: string;
  teleconsultEnabled: boolean;
}

const asStr = (val: unknown, fallback = ""): string =>
  typeof val === "string" ? val : typeof val === "number" ? String(val) : fallback;

const asBool = (val: unknown): boolean => val === true || val === "true";

const asNum = (val: unknown): number => {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const asStrArray = (val: unknown): string[] =>
  Array.isArray(val) ? val.filter((x): x is string => typeof x === "string") : [];

/**
 * Server-only Admin SDK directory loader.
 * Enforces publication eligibility and strict public-field allowlist.
 * Never swallows database/configuration errors into an empty array.
 */
export async function getAllApprovedDirectoryItems(): Promise<PublicDirectoryItem[]> {
  if (typeof window !== "undefined") {
    throw new Error("[server-db] Refusing to execute Admin SDK query in browser context.");
  }

  try {
    const db = getAdminDb();
    const snap = await db.collection("directory").limit(1000).get();

    const items: PublicDirectoryItem[] = [];

    for (const docSnap of snap.docs) {
      const data = (docSnap.data() || {}) as Record<string, any>;

      // Exclude locked records
      if (data.adminLocked === true) continue;

      // Explicit publication check (never auto-publish missing flags)
      const isPublished =
        data.publicationStatus === "published" ||
        (data.publicationStatus === undefined && data.isPublished === true);
      if (!isPublished) continue;

      const basicInfo = (data.basicInfo && typeof data.basicInfo === "object" ? data.basicInfo : {}) as Record<string, any>;
      const instInfo = (data.institutionInfo && typeof data.institutionInfo === "object" ? data.institutionInfo : {}) as Record<string, any>;

      const name =
        asStr(data.name) ||
        asStr(data.legalName) ||
        asStr(basicInfo.fullName) ||
        asStr(data.firstName) ||
        "Unknown Entity";
      const subtitle =
        asStr(data.subCategory) ||
        asStr(data.specialty) ||
        asStr(data.category) ||
        asStr(basicInfo.specialityName) ||
        "Service Provider";
      const city = asStr(data.city) || asStr(data.district) || "Unknown";
      const state = asStr(data.state) || "Odisha";
      const country = asStr(data.country) || "India";

      const tags = asStrArray(data.tags).join(" ");
      const services = asStrArray(data.services).join(" ");
      const about = asStr(data.about) || asStr(data.description);
      const category = asStr(data.category);
      const institution = asStr(data.institution) || asStr(instInfo.name);
      const institutionSlug = asStr(data.institutionSlug) || asStr(instInfo.slug);
      const memberRole = asStr(data.memberRole) || asStr(data.vimsarRole);
      const batchYear = asStr(data.batchYear);
      const department = asStr(data.department) || subtitle;
      const qualification = asStr(data.qualification);

      const searchableString =
        `${name} ${subtitle} ${department} ${qualification} ${institution} ${batchYear} ${city} ${state} ${country} ${tags} ${services} ${about} ${category}`.toLowerCase();

      // Explicit public-field allowlist (excludes banking, dob, maritalStatus, private admin fields)
      items.push({
        id: docSnap.id,
        type: category ? category.toLowerCase() : "unknown",
        name,
        subtitle,
        location: `${city}, ${state}`,
        rating: asNum(data.rating),
        verified: asBool(data.verified),
        country,
        state,
        district: city,
        searchableString,
        profileImage:
          asStr(data.profileImage) ||
          asStr(data.image) ||
          asStr(data.logoUrl) ||
          "/images/doctor.png",
        experience: asStr(data.experience),
        category,
        institution,
        institutionSlug,
        hospitalSlugs: asStrArray(data.hospitalSlugs),
        role: asStr(data.designation) || asStr(data.role),
        memberRole,
        batchYear,
        department,
        qualification,
        whatsappBookingNumber:
          asStr(data.whatsappBookingNumber) ||
          asStr(data.phone) ||
          asStr(data.nationalPhoneNumber),
        opdTimings: asStr(data.opdTimings) || asStr(data.opdSchedule),
        currentHospital: asStr(data.currentHospital) || asStr(data.hospitalName),
        teleconsultEnabled: asBool(data.teleconsultEnabled),
      });
    }

    return items;
  } catch (error: any) {
    console.error("[server-db] Directory Admin SDK query failed:", error?.message || error);
    throw error;
  }
}
