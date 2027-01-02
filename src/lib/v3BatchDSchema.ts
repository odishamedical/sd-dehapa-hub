export interface HomepageSectionConfig {
  id: string;
  key: string;
  label: string;
  visible: boolean;
  order: number;
  title: string;
  subtitle: string;
}

export interface NavMenuItemConfig {
  id: string;
  label: string;
  href: string;
  visible: boolean;
  order: number;
  badge?: string;
}

export interface WebsiteControlConfig {
  status: "draft" | "published";
  version: number;
  claimButtonPolicy: "profile_page_only";
  sections: HomepageSectionConfig[];
  navMenus: NavMenuItemConfig[];
  seo: {
    title: string;
    description: string;
  };
  updatedBy?: string;
  updatedAt?: string | null;
  publishedBy?: string;
  publishedAt?: string | null;
}

export const DEFAULT_WEBSITE_CONFIG: WebsiteControlConfig = {
  status: "draft",
  version: 1,
  claimButtonPolicy: "profile_page_only",
  sections: [
    {
      id: "sec-hero",
      key: "hero",
      label: "Hero Search & Quick Actions",
      visible: true,
      order: 1,
      title: "Find Trusted Doctors, Hospitals & Diagnostics Across Odisha",
      subtitle: "Verified healthcare directory & patient empowerment.",
    },
    {
      id: "sec-emergency",
      key: "emergency_strip",
      label: "Homepage Emergency Network Strip",
      visible: true,
      order: 2,
      title: "24x7 Emergency Ambulance & Blood Bank Contacts",
      subtitle: "Direct phone directory — call before dispatch.",
    },
    {
      id: "sec-featured",
      key: "featured_providers",
      label: "Featured Paid Provider Listings",
      visible: true,
      order: 3,
      title: "Featured Healthcare Partners",
      subtitle: "Sponsored verified clinics & hospitals.",
    },
    {
      id: "sec-ad-top",
      key: "ad_slot_top",
      label: "Top AdSense / Sponsor Banner Slot",
      visible: true,
      order: 4,
      title: "Sponsored Health Awareness Banner",
      subtitle: "Configured via Ads & Promotions Manager.",
    },
    {
      id: "sec-library",
      key: "health_library",
      label: "DEHAPA Health Library & A-Z Conditions",
      visible: true,
      order: 5,
      title: "Patient Health Guides & A–Z Conditions",
      subtitle: "Doctor-authored medical books in English & Hindi.",
    },
  ],
  navMenus: [
    { id: "nav-doctors", label: "Doctors", href: "/v3/doctors", visible: true, order: 1 },
    { id: "nav-hospitals", label: "Hospitals", href: "/v3/hospitals", visible: true, order: 2 },
    { id: "nav-diag", label: "Diagnostics", href: "/v3/diagnostics", visible: true, order: 3 },
    { id: "nav-guides", label: "Health Library", href: "/v3/guides", visible: true, order: 4 },
    { id: "nav-emerg", label: "Emergency", href: "/v3/emergency", visible: true, order: 5, badge: "24x7" },
    { id: "nav-dash", label: "Dashboard", href: "/portal", visible: true, order: 6 },
  ],
  seo: {
    title: "DEHAPA | Trusted Healthcare Directory, Hospitals & Health Guides",
    description: "Find doctors, hospitals, diagnostic centers, emergency contacts, and doctor-authored health books across Odisha & India.",
  },
};

export interface HealthLibraryItem {
  id: string;
  itemType: "book" | "chapter" | "condition";
  title: string;
  slug: string;
  parentBookSlug?: string;
  authorName: string;
  visibility: "show" | "hide";
  status: "draft" | "published";
  editorialApproval: "pending" | "approved" | "changes_requested";
  seoTitle: string;
  seoDescription: string;
  order: number;
  version: number;
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface AdCampaignRecord {
  id: string;
  title: string;
  campaignType: "banner" | "adsense_slot" | "featured_provider";
  placementSlot: "home_top" | "home_mid" | "directory_sidebar" | "profile_footer";
  sponsorName: string;
  sponsorId: string;
  providerId?: string;
  adSenseUnitId?: string;
  targetUrl?: string;
  startDate: string;
  endDate: string;
  status: "active" | "paused" | "scheduled";
  impressions: number;
  clicks: number;
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface EmergencyListingRecord {
  id: string;
  name: string;
  serviceType: "ambulance" | "blood_bank" | "emergency_contact";
  district: string;
  city: string;
  serviceAreas: string;
  phone: string;
  altPhone?: string;
  contactVerifiedDate: string;
  status: "active" | "inactive";
  showOnHomepage: boolean;
  availabilityNote: string;
  updatedBy?: string;
  updatedAt?: string | null;
}
