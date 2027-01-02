export interface HospitalBranch {
  id: string;
  name: string;
  city: string;
  district: string;
  address: string;
  phone: string;
}

export interface HospitalRecord {
  id: string;
  name: string;
  slug: string;
  district: string;
  city: string;
  serviceAreas: string;
  contactPhone: string;
  contactEmail: string;
  facilities: string[];
  branches: HospitalBranch[];
  publicationStatus: "draft" | "published";
  verificationStatus: "unverified" | "verified";
  version: number;
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface HospitalDepartmentRecord {
  id: string;
  hospitalId: string;
  hospitalName: string;
  name: string;
  slug: string;
  headDoctorName: string;
  services: string[];
  status: "draft" | "published";
  approvalStatus: "pending" | "approved" | "rejected";
  version: number;
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface DoctorAffiliationRecord {
  id: string;
  doctorProviderId: string;
  doctorName: string;
  hospitalId: string;
  hospitalName: string;
  departmentId: string;
  departmentName: string;
  roleTitle: string;
  status: "pending" | "approved" | "rejected";
  history: { action: string; actorEmail: string; note: string; at: string }[];
  reviewedBy?: string | null;
  reviewedAt?: string | null;
}

export interface OpdScheduleRecord {
  id: string;
  doctorProviderId: string;
  doctorName: string;
  hospitalId: string;
  hospitalName: string;
  departmentId: string;
  departmentName: string;
  days: string[];
  startTime: string;
  endTime: string;
  roomNo: string;
  status: "draft" | "approved";
  history: { action: string; actorEmail: string; note: string; at: string }[];
  approvedBy?: string | null;
  approvedAt?: string | null;
}

export interface ProviderChangeRequestRecord {
  id: string;
  providerId: string;
  providerName: string;
  ownerUid: string;
  ownerEmail: string;
  changeType: "non_sensitive" | "sensitive";
  proposedChanges: Record<string, any>;
  status: "auto_applied" | "pending_review" | "approved" | "rejected";
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt?: string | null;
}
