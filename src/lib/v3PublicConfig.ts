import { getAdminDb } from "@/lib/v3AdminServer";
import { DEFAULT_WEBSITE_CONFIG } from "@/lib/v3BatchDSchema";
import { HIDDEN_BOOK_SLUGS } from "@/data/v3Books";

export interface V3PublicConfigPayload {
  website: {
    version: number;
    claimButtonPolicy: "profile_page_only";
    sections: typeof DEFAULT_WEBSITE_CONFIG.sections;
    navMenus: typeof DEFAULT_WEBSITE_CONFIG.navMenus;
    seo: typeof DEFAULT_WEBSITE_CONFIG.seo;
  };
  hiddenBookSlugs: string[];
  publishedLibraryItems: Array<{
    id: string;
    itemType: string;
    title: string;
    slug: string;
    authorName: string;
    seoTitle: string;
    seoDescription: string;
    order: number;
  }>;
  activeAds: Array<{
    id: string;
    title: string;
    campaignType: string;
    placementSlot: string;
    sponsorName: string;
    adSenseUnitId?: string;
    targetUrl?: string;
  }>;
  activeEmergencies: Array<{
    id: string;
    name: string;
    serviceType: string;
    district: string;
    city: string;
    serviceAreas: string;
    phone: string;
    contactVerifiedDate: string;
    showOnHomepage: boolean;
    availabilityNote: string;
  }>;
}

export async function getPublishedV3PublicConfig(): Promise<V3PublicConfigPayload> {
  try {
    const db = getAdminDb();
    const today = new Date().toISOString().slice(0, 10);

    const [pubWebSnap, libSnap, adsSnap, emergSnap] = await Promise.all([
      db.collection("site_config").doc("v3_homepage_published").get(),
      db.collection("health_library_items").get(),
      db.collection("ad_campaigns").get(),
      db.collection("emergencies").get(),
    ]);

    const rawWeb = pubWebSnap.exists
      ? { ...DEFAULT_WEBSITE_CONFIG, ...(pubWebSnap.data() as any) }
      : DEFAULT_WEBSITE_CONFIG;

    const sections = [...(rawWeb.sections || DEFAULT_WEBSITE_CONFIG.sections)]
      .filter((s: any) => s.visible !== false)
      .sort((a: any, b: any) => (a.order || 0) - (b.order || 0));

    const navMenus = [...(rawWeb.navMenus || DEFAULT_WEBSITE_CONFIG.navMenus)]
      .filter((m: any) => m.visible !== false)
      .sort((a: any, b: any) => (a.order || 0) - (b.order || 0));

    const hiddenSet = new Set<string>(Array.from(HIDDEN_BOOK_SLUGS));
    const publishedLibraryItems: V3PublicConfigPayload["publishedLibraryItems"] = [];

    for (const d of libSnap.docs) {
      const data = d.data() as any;
      const slug = String(data.slug || "").trim();
      if (!slug) continue;
      if (data.visibility === "hide" || data.status !== "published") {
        hiddenSet.add(slug);
      } else {
        hiddenSet.delete(slug);
        publishedLibraryItems.push({
          id: d.id,
          itemType: data.itemType || "book",
          title: data.title || "",
          slug,
          authorName: data.authorName || "",
          seoTitle: data.seoTitle || "",
          seoDescription: data.seoDescription || "",
          order: Number(data.order || 1),
        });
      }
    }
    publishedLibraryItems.sort((a, b) => a.order - b.order);

    const activeAds: V3PublicConfigPayload["activeAds"] = [];
    for (const d of adsSnap.docs) {
      const data = d.data() as any;
      if (data.status !== "active") continue;
      const start = String(data.startDate || "");
      const end = String(data.endDate || "");
      if (start && today < start) continue;
      if (end && today > end) continue;
      activeAds.push({
        id: d.id,
        title: data.title || "",
        campaignType: data.campaignType || "banner",
        placementSlot: data.placementSlot || "home_top",
        sponsorName: data.sponsorName || "Sponsored",
        adSenseUnitId: data.adSenseUnitId || "",
        targetUrl: data.targetUrl || "",
      });
    }

    const activeEmergencies: V3PublicConfigPayload["activeEmergencies"] = [];
    for (const d of emergSnap.docs) {
      const data = d.data() as any;
      if (data.status !== "active") continue;
      activeEmergencies.push({
        id: d.id,
        name: data.name || "",
        serviceType: data.serviceType || "ambulance",
        district: data.district || "",
        city: data.city || "",
        serviceAreas: data.serviceAreas || "",
        phone: data.phone || "",
        contactVerifiedDate: data.contactVerifiedDate || "",
        showOnHomepage: Boolean(data.showOnHomepage),
        availabilityNote:
          data.availabilityNote ||
          "Contact directly by phone — real-time availability not claimed",
      });
    }

    return {
      website: {
        version: Number(rawWeb.version || 1),
        claimButtonPolicy: "profile_page_only",
        sections,
        navMenus,
        seo: rawWeb.seo || DEFAULT_WEBSITE_CONFIG.seo,
      },
      hiddenBookSlugs: Array.from(hiddenSet),
      publishedLibraryItems,
      activeAds,
      activeEmergencies,
    };
  } catch {
    return {
      website: {
        version: 1,
        claimButtonPolicy: "profile_page_only",
        sections: DEFAULT_WEBSITE_CONFIG.sections,
        navMenus: DEFAULT_WEBSITE_CONFIG.navMenus,
        seo: DEFAULT_WEBSITE_CONFIG.seo,
      },
      hiddenBookSlugs: Array.from(HIDDEN_BOOK_SLUGS),
      publishedLibraryItems: [],
      activeAds: [],
      activeEmergencies: [],
    };
  }
}

export async function isLibrarySlugPublic(slug: string): Promise<boolean> {
  const cfg = await getPublishedV3PublicConfig();
  return !cfg.hiddenBookSlugs.includes(slug);
}
