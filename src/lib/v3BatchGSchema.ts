export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "rescheduled";
export type ConsultationType = "in_person_opd" | "teleconsult";

export interface AppointmentRecord {
  id: string;
  patientUid: string;
  patientName: string;
  doctorProviderId: string;
  doctorName: string;
  hospitalId: string;
  hospitalName: string;
  appointmentDate: string;
  slotTime: string;
  consultationType: ConsultationType;
  status: AppointmentStatus;
  history: { action: string; actorEmail: string; note: string; at: string }[];
}

export interface ConsultationRequestRecord {
  id: string;
  patientUid: string;
  patientName: string;
  consultationType: "online" | "offline";
  doctorProviderId: string;
  doctorName: string;
  status: "requested" | "assigned" | "scheduled" | "completed" | "cancelled";
  teleconsultSession?: {
    sessionCode: string;
    scheduledAt: string;
    techStatus: string;
    liveVideoEnabled: false;
  } | null;
}

export interface PatientReferralRecord {
  id: string;
  patientUid: string;
  patientName: string;
  fromDoctorId: string;
  fromDoctorName: string;
  toTargetId: string;
  toTargetName: string;
  recipientUid: string;
  reasonSummary: string;
  status: "pending" | "accepted" | "completed" | "declined";
  history: { action: string; actorEmail: string; note: string; at: string }[];
}

export interface PrescriptionRecord {
  id: string;
  patientUid: string;
  patientName: string;
  clinicianUid: string;
  clinicianEmail: string;
  clinicianName: string;
  medicationsSummary: string;
  status: "draft" | "finalized" | "cancelled";
  version: number;
  history: { action: string; actorEmail: string; note: string; at: string }[];
}

export interface PatientConsentRecord {
  id: string;
  patientUid: string;
  patientName: string;
  granteeUid: string;
  granteeEmail: string;
  scope: "read_records";
  status: "active" | "revoked";
  grantedAt: string | null;
  revokedAt?: string | null;
}
