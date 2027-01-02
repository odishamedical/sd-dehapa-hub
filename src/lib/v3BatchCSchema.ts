export type ImportStatus = "pending" | "approved" | "rejected" | "skipped";
export type ClaimReviewStatus = "pending" | "approved" | "rejected" | "more_info_requested";
export type VerificationReviewStatus = "pending_review" | "verified" | "rejected" | "suspended";

export interface DuplicateMatchInfo {
  matchedProviderId: string;
  matchedProviderName: string;
  matchReason: "source_id" | "phone" | "name_location";
}

export interface MatchedProviderSnapshot {
  id: string;
  name: string;
  category: string;
  subCategory: string;
  district: string;
  city: string;
  locality: string;
  pin: string;
  address: string;
  phone: string;
  email: string;
  claimStatus: string;
  credentialStatus: string;
  publicationStatus: string;
}

export interface StagedImportRecord {
  id: string;
  batchId: string;
  sourceId: string;
  sourceType: string;
  name: string;
  category: string;
  subCategory: string;
  country: string;
  state: string;
  district: string;
  city: string;
  locality: string;
  pin: string;
  address: string;
  phone: string;
  email: string;
  registrationNumber: string;
  status: ImportStatus;
  duplicateMatch: DuplicateMatchInfo | null;
  matchedProviderSnapshot?: MatchedProviderSnapshot | null;
  createdProviderId?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  createdAt?: string | null;
}

export interface ImportBatchSummary {
  id: string;
  sourceName: string;
  sourceType: string;
  districtScope: string;
  totalRecords: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  skippedCount: number;
  duplicateCount: number;
  createdBy: string;
  createdAt: string | null;
}

export interface ProfileClaimRecord {
  id: string;
  providerId: string;
  providerName: string;
  providerCategory: string;
  district: string;
  city: string;
  applicantUid: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  relationship: string;
  evidenceSummary: string;
  evidenceDocRef: string;
  status: ClaimReviewStatus;
  reviewerUid?: string | null;
  reviewerEmail?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  history: { action: string; actorEmail: string; note: string; at: string }[];
  createdAt: string | null;
}

export interface CredentialVerificationRecord {
  id: string;
  providerId: string;
  providerName: string;
  professionalCategory: string;
  registrationNumber: string;
  issuingCouncil: string;
  verificationSource?: string;
  evidenceRef: string;
  district: string;
  city: string;
  status: VerificationReviewStatus;
  reviewerUid?: string | null;
  reviewerEmail?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  history: { action: string; actorEmail: string; note: string; at: string }[];
  createdAt: string | null;
}

export function normalizeText(val: unknown): string {
  return String(val || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function normalizePhone(val: unknown): string {
  const digits = String(val || "").replace(/\D/g, "");
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function detectProviderDuplicate(
  candidate: {
    sourceId?: string;
    phone?: string;
    name?: string;
    district?: string;
    city?: string;
  },
  existingProviders: Array<{
    id: string;
    name?: string;
    phone?: string;
    district?: string;
    city?: string;
    sourceId?: string;
    googlePlaceId?: string;
    isDeleted?: boolean;
  }>
): DuplicateMatchInfo | null {
  const candSourceId = String(candidate.sourceId || "").trim();
  const candPhone = normalizePhone(candidate.phone);
  const candName = normalizeText(candidate.name);
  const candDistrict = normalizeText(candidate.district);
  const candCity = normalizeText(candidate.city);

  for (const p of existingProviders) {
    if (p.isDeleted) continue;
    const pSourceId = String(p.sourceId || p.googlePlaceId || "").trim();
    if (candSourceId && pSourceId && candSourceId === pSourceId) {
      return {
        matchedProviderId: p.id,
        matchedProviderName: p.name || p.id,
        matchReason: "source_id",
      };
    }

    const pPhone = normalizePhone(p.phone);
    if (candPhone && candPhone.length === 10 && pPhone && candPhone === pPhone) {
      return {
        matchedProviderId: p.id,
        matchedProviderName: p.name || p.id,
        matchReason: "phone",
      };
    }

    const pName = normalizeText(p.name);
    const pDistrict = normalizeText(p.district);
    const pCity = normalizeText(p.city);
    if (
      candName &&
      pName &&
      candName === pName &&
      ((candDistrict && pDistrict && candDistrict === pDistrict) ||
        (candCity && pCity && candCity === pCity))
    ) {
      return {
        matchedProviderId: p.id,
        matchedProviderName: p.name || p.id,
        matchReason: "name_location",
      };
    }
  }

  return null;
}
