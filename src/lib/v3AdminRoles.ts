export type V3AdminRole =
  | "super_admin"
  | "platform_admin"
  | "district_manager"
  | "verification_officer"
  | "content_editor"
  | "ads_manager"
  | "support_agent"
  | "hospital_manager"
  | "clinician"
  | "provider_manager";

export const V3_ADMIN_ROLES: {
  id: V3AdminRole;
  label: string;
  scope: string;
  badgeColor: string;
}[] = [
  { id: "super_admin", label: "Super Admin", scope: "Entire platform, role grants & critical settings", badgeColor: "bg-[#092B4C] text-white" },
  { id: "platform_admin", label: "Platform Admin", scope: "Directory & content ops (no role grants)", badgeColor: "bg-[#0878D1] text-white" },
  { id: "district_manager", label: "District Manager", scope: "Assigned Odisha/India districts only", badgeColor: "bg-[#00A99D] text-white" },
  { id: "verification_officer", label: "Verification Officer", scope: "Claims & credential review queue", badgeColor: "bg-indigo-600 text-white" },
  { id: "content_editor", label: "Content Editor", scope: "Health library & CMS pages", badgeColor: "bg-sky-100 text-[#0878D1]" },
  { id: "ads_manager", label: "Advertising Manager", scope: "Featured placements & sponsor campaigns", badgeColor: "bg-amber-100 text-amber-900" },
  { id: "support_agent", label: "Support Agent", scope: "Patient inquiries & outreach tickets", badgeColor: "bg-slate-200 text-[#092B4C]" },
  { id: "hospital_manager", label: "Hospital Manager", scope: "Assigned hospitals, draft depts & OPD schedules only", badgeColor: "bg-cyan-100 text-cyan-900" },
  { id: "clinician", label: "Authorized Clinician", scope: "Prescriptions & consented patient records only", badgeColor: "bg-emerald-100 text-emerald-900" },
  { id: "provider_manager", label: "Provider Manager", scope: "Own verified hospital/doctor profile only", badgeColor: "bg-teal-50 text-[#00A99D]" },
];

export const ADMIN_DASHBOARD_ROLES: V3AdminRole[] = [
  "super_admin",
  "platform_admin",
  "district_manager",
  "verification_officer",
  "content_editor",
  "ads_manager",
  "support_agent",
  "hospital_manager",
  "clinician",
];

export interface BlueprintModuleNav {
  id: string;
  number: string;
  label: string;
  batch: "A" | "B" | "C" | "D" | "E" | "F" | "G";
  implementedInBatchA: boolean;
  allowedRoles: V3AdminRole[];
}

export const BLUEPRINT_MODULES: BlueprintModuleNav[] = [
  { id: "overview", number: "01", label: "Overview", batch: "A", implementedInBatchA: true, allowedRoles: ADMIN_DASHBOARD_ROLES },
  { id: "users-roles", number: "02", label: "Identity & Access", batch: "A", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin"] },
  { id: "providers", number: "03", label: "Provider Directory", batch: "B", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "district_manager", "verification_officer"] },
  { id: "imports", number: "04", label: "Imports & Enrichment", batch: "C", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "district_manager"] },
  { id: "claims", number: "05", label: "Claims & Verification", batch: "C", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "verification_officer"] },
  { id: "hospitals", number: "06", label: "Hospital & Depts", batch: "E", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "district_manager", "hospital_manager"] },
  { id: "content", number: "07", label: "Website & Content", batch: "D", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "content_editor"] },
  { id: "emergency", number: "08", label: "Emergency Network", batch: "D", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "district_manager"] },
  { id: "ads", number: "09", label: "Ads & Promotions", batch: "D", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "ads_manager"] },
  { id: "revenue", number: "10", label: "Revenue & Billing", batch: "F", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "ads_manager"] },
  { id: "inquiries", number: "11", label: "Inquiries & Outreach", batch: "D", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "support_agent"] },
  { id: "care-ops", number: "12", label: "Care Operations", batch: "G", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin", "hospital_manager", "clinician"] },
  { id: "audit", number: "13", label: "Audit & Settings", batch: "A", implementedInBatchA: true, allowedRoles: ["super_admin", "platform_admin"] },
];

export function isDashboardRole(role: string | undefined | null): role is V3AdminRole {
  return Boolean(role && ADMIN_DASHBOARD_ROLES.includes(role as V3AdminRole));
}
