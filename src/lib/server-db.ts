const IS_STAGING =
  (process.env.DEHAPA_RUNTIME_ENV || process.env.NEXT_PUBLIC_DEHAPA_ENV || "").trim().toLowerCase() === "staging";
const PROJECT_ID = (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || (IS_STAGING ? "" : "sd-auth-center")).trim();
const REST_BASE_URL = PROJECT_ID
  ? `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`
  : "";

/**
 * Server-Side bypass of Firebase Client SDK to prevent Vercel Node freezing.
 * Fetches all verified directory items (doctors, hospitals, labs, etc.)
 */
export async function getAllApprovedDirectoryItems(): Promise<any[]> {
  try {
    if (IS_STAGING && (!PROJECT_ID || PROJECT_ID === "sd-auth-center")) {
      console.error("[DEHAPA STAGING GUARD] server-db refused production projectId in staging.");
      return [];
    }
    if (!REST_BASE_URL) return [];
    const res = await fetch(`${REST_BASE_URL}/directory?pageSize=1000`, { 
      cache: "no-store" 
    });
    
    if (!res.ok) {
      console.error(`Failed to fetch directory from REST API: ${res.status} ${res.statusText}`);
      return [];
    }

    const data = await res.json();
    if (!data.documents) return [];

    return data.documents.map((doc: any) => {
      const fields = doc.fields || {};
      const id = doc.name.split('/').pop();
      
      const getString = (key: string) => fields[key]?.stringValue || "";
      const getBoolean = (key: string) => fields[key]?.booleanValue || false;
      const getNumber = (key: string) => fields[key]?.integerValue ? Number(fields[key].integerValue) : (fields[key]?.doubleValue || 0);

      const getNestedString = (mapField: string, key: string) => fields[mapField]?.mapValue?.fields?.[key]?.stringValue || "";
      const getArray = (key: string) => fields[key]?.arrayValue?.values?.map((v:any) => v.stringValue) || [];

      const adminLocked = getBoolean("adminLocked");
      if (adminLocked) return null; // Filter locked out completely

      const name = getString("name") || getString("legalName") || getNestedString("basicInfo", "fullName") || getString("firstName") || "Unknown Entity";
      const subtitle = getString("subCategory") || getString("specialty") || getString("category") || getNestedString("basicInfo", "specialityName") || "Service Provider";
      const city = getString("city") || getString("district") || "Unknown";
      const state = getString("state") || "Odisha";
      const country = getString("country") || "India";

      const tags = getArray("tags").join(' ');
      const services = getArray("services").join(' ');
      const about = getString("about") || getString("description") || "";
      const category = getString("category");
      const institution = getString("institution") || getNestedString("institutionInfo", "name");
      const institutionSlug = getString("institutionSlug") || getNestedString("institutionInfo", "slug");
      const memberRole = getString("memberRole") || getString("vimsarRole");
      const batchYear = getString("batchYear");
      const department = getString("department") || subtitle;
      const qualification = getString("qualification");
      const whatsappBookingNumber = getString("whatsappBookingNumber") || getString("phone") || getString("nationalPhoneNumber");
      const opdTimings = getString("opdTimings") || getString("opdSchedule");
      const currentHospital = getString("currentHospital") || getString("hospitalName");
      const teleconsultEnabled = getBoolean("teleconsultEnabled");
      const hospitalSlugs = getArray("hospitalSlugs");
      const designation = getString("designation") || getString("role");

      const searchableString = `${name} ${subtitle} ${department} ${qualification} ${institution} ${batchYear} ${city} ${state} ${country} ${tags} ${services} ${about} ${category}`.toLowerCase();

      return {
        id,
        type: category ? category.toLowerCase() : 'unknown',
        name,
        subtitle,
        location: `${city}, ${state}`,
        rating: getNumber("rating"),
        verified: getBoolean("verified"),
        country,
        state,
        district: city, // treat city as district
        searchableString,
        profileImage: getString("profileImage") || getString("image") || getString("logoUrl") || "/images/doctor.png",
        experience: getString("experience"),
        category, // needed for sitemap filtering
        institution,
        institutionSlug,
        hospitalSlugs,
        role: designation,
        memberRole,
        batchYear,
        department,
        qualification,
        whatsappBookingNumber,
        opdTimings,
        currentHospital,
        teleconsultEnabled,
      };
    }).filter(Boolean);

  } catch (error) {
    console.error("Error fetching directory items via REST:", error);
    return [];
  }
}
