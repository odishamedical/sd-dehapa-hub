export const V3_PROVIDER_CATEGORIES = [
  "Doctor",
  "Hospital",
  "Nursing Home",
  "Diagnostic Center",
  "Pharmacy",
  "Blood Bank",
  "Ambulance Service",
  "Medical College",
  "Home Healthcare",
  "Medical Equipment Supplier",
  "Pharmaceutical Company",
  "Distributor",
  "Healthcare NGO",
  "Research Institution",
] as const;

export type V3ProviderCategory = (typeof V3_PROVIDER_CATEGORIES)[number];

export type PublicationStatus = "draft" | "published" | "archived";
export type ClaimStatus = "unclaimed" | "pending" | "claimed";
export type CredentialStatus = "unverified" | "pending_review" | "verified" | "suspended";

export interface V3ProviderRecord {
  id: string;
  name: string;
  category: V3ProviderCategory | string;
  subCategory: string;
  primarySpecialty?: string;

  // Geography (Global -> Local)
  country: string;
  state: string;
  district: string;
  city: string;
  locality: string;
  pin: string;
  address: string;

  // Contact & Ops
  phone: string;
  email: string;
  website: string;
  opdTimings: string;
  registrationNumber: string;

  // Separated Trust & Lifecycle Statuses
  publicationStatus: PublicationStatus;
  claimStatus: ClaimStatus;
  credentialStatus: CredentialStatus;

  // Legacy DEHAPA directory compatibility flags
  isClaimed: boolean;
  verifiedByDoctor: boolean;
  verified: boolean;
  ownerUid?: string;

  // Provenance, Versioning & Soft Delete
  source: string;
  version: number;
  isDeleted: boolean;
  deletedAt?: string | null;
  deletedBy?: string | null;
  deleteReason?: string | null;
  updatedBy?: string;
  updatedAt?: string | null;
}

export function normalizeProviderDoc(id: string, raw: Record<string, any>): V3ProviderRecord {
  const claimStatus: ClaimStatus =
    raw.claimStatus || (raw.isClaimed || raw.claimed ? "claimed" : "unclaimed");
  const credentialStatus: CredentialStatus =
    raw.credentialStatus ||
    (raw.verifiedByDoctor || raw.verified ? "verified" : "unverified");
  const publicationStatus: PublicationStatus =
    raw.publicationStatus || (raw.isDeleted ? "archived" : "published");

  return {
    id,
    name: raw.name || "",
    category: raw.category || "Doctor",
    subCategory: raw.subCategory || raw.primarySpecialty || "",
    primarySpecialty: raw.primarySpecialty || raw.subCategory || "",
    country: raw.country || "India",
    state: raw.state || "Odisha",
    district: raw.district || "",
    city: raw.city || "",
    locality: raw.locality || "",
    pin: raw.pin || "",
    address: raw.address || "",
    phone: raw.phone || "",
    email: raw.email || "",
    website: raw.website || "",
    opdTimings: raw.opdTimings || "",
    registrationNumber: raw.registrationNumber || raw.regNumber || "",
    publicationStatus,
    claimStatus,
    credentialStatus,
    isClaimed: claimStatus === "claimed",
    verifiedByDoctor: credentialStatus === "verified",
    verified: credentialStatus === "verified",
    ownerUid: raw.ownerUid || "",
    source: raw.source || "admin_v3",
    version: typeof raw.version === "number" ? raw.version : 1,
    isDeleted: Boolean(raw.isDeleted),
    deletedAt: raw.deletedAt?.toDate ? raw.deletedAt.toDate().toISOString() : raw.deletedAt || null,
    deletedBy: raw.deletedBy || null,
    deleteReason: raw.deleteReason || null,
    updatedBy: raw.updatedBy || "",
    updatedAt: raw.updatedAt?.toDate ? raw.updatedAt.toDate().toISOString() : null,
  };
}
