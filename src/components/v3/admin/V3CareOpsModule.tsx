"use client";

import React, { useCallback, useEffect, useState } from "react";
import { V3AdminRole } from "@/lib/v3AdminRoles";
import {
  AppointmentRecord,
  ConsultationRequestRecord,
  PatientConsentRecord,
  PatientReferralRecord,
  PrescriptionRecord,
} from "@/lib/v3BatchGSchema";
import {
  CalendarCheck,
  FileText,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  Stethoscope,
  Video,
  X,
} from "lucide-react";

interface Props {
  role: V3AdminRole;
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string | null) => void;
}

export default function V3CareOpsModule({ role, authedFetch, onToast }: Props) {
  const [tab, setTab] = useState<"appointments" | "consultations" | "referrals" | "prescriptions" | "privacy">("appointments");
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [consultations, setConsultations] = useState<ConsultationRequestRecord[]>([]);
  const [referrals, setReferrals] = useState<PatientReferralRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
  const [consents, setConsents] = useState<PatientConsentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [aptOpen, setAptOpen] = useState(false);
  const [aptForm, setAptForm] = useState({
    patientName: "Synthetic Patient A",
    doctorProviderId: "stg-doc-001",
    doctorName: "Dr. Test Aarav Sen",
    hospitalId: "stg-hosp-001",
    hospitalName: "Staging Model Medical Center",
    appointmentDate: "2027-01-10",
    slotTime: "10:30",
    consultationType: "in_person_opd",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [aData, cData, rData, cnsData] = await Promise.all([
        authedFetch("/api/v3/care/appointments"),
        authedFetch("/api/v3/care/consultations"),
        authedFetch("/api/v3/care/referrals"),
        authedFetch("/api/v3/care/consents"),
      ]);
      setAppointments(aData.appointments || []);
      setConsultations(cData.consultations || []);
      setReferrals(rData.referrals || []);
      setConsents(cnsData.consents || []);

      if (["super_admin", "platform_admin", "clinician"].includes(role)) {
        const rxData = await authedFetch("/api/v3/care/prescriptions");
        setPrescriptions(rxData.prescriptions || []);
      }
    } catch (err: any) {
      onToast(err.message || "Failed to load Care Operations.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, role, onToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateApt = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch("/api/v3/care/appointments", {
        method: "POST",
        body: JSON.stringify(aptForm),
      });
      onToast("Scheduled synthetic appointment.");
      setAptOpen(false);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAptStatus = async (id: string, status: string) => {
    try {
      await authedFetch("/api/v3/care/appointments", {
        method: "PATCH",
        body: JSON.stringify({ id, status }),
      });
      onToast(`Appointment updated → ${status}.`);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#092B4C] flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-[#0878D1]" />
              Healthcare Services &amp; Patient Operations
            </h2>
            <p className="text-xs text-slate-500">
              Staging-only appointments, consultations, referrals, clinician prescriptions &amp; consent-gated health records.
            </p>
          </div>
          {role !== "clinician" && (
            <button
              type="button"
              onClick={() => setAptOpen(true)}
              className="inline-flex items-center gap-1.5 bg-[#0878D1] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Schedule Appointment
            </button>
          )}
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-[11px] text-amber-900 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>Privacy &amp; Staging Guardrail:</strong> Synthetic data only. Live video consultations are disabled (`liveConsultationsEnabled: false`), and Super Admin has NO unrestricted access to private patient medical records without active patient consent.
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["appointments", `Appointments (${appointments.length})`, CalendarCheck],
            ["consultations", `Teleconsult Admin (${consultations.length})`, Video],
            ["referrals", `Referrals (${referrals.length})`, Send],
            ["prescriptions", `Prescriptions (${prescriptions.length})`, FileText],
            ["privacy", `Consent & Records (${consents.length})`, ShieldCheck],
          ].map(([key, label, Icon]: any) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                tab === key ? "bg-[#092B4C] text-white" : "bg-[#F3F8FC] text-[#092B4C]"
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-[#7CE8DF]" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs divide-y divide-[#E8F1F8]">
        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-slate-500">
            Loading healthcare operations...
          </div>
        ) : tab === "appointments" ? (
          appointments.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No synthetic appointments scheduled yet.</div>
          ) : (
            appointments.map((a) => (
              <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#092B4C]">{a.patientName}</span>
                    <span className="text-xs text-[#0878D1] font-semibold">→ {a.doctorName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#00A99D] text-[10px] font-extrabold uppercase">{a.status}</span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {a.hospitalName} • {a.appointmentDate} at {a.slotTime} ({a.consultationType.replace(/_/g, " ")})
                  </div>
                </div>
                {role !== "clinician" && a.status === "pending" && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleAptStatus(a.id, "cancelled")} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer">
                      Cancel
                    </button>
                    <button type="button" onClick={() => handleAptStatus(a.id, "confirmed")} className="px-3 py-1.5 rounded-xl bg-[#00A99D] text-white text-xs font-bold cursor-pointer">
                      Confirm
                    </button>
                  </div>
                )}
              </div>
            ))
          )
        ) : tab === "consultations" ? (
          consultations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No consultation requests yet.</div>
          ) : (
            consultations.map((c) => (
              <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[#092B4C]">
                    {c.patientName} → {c.doctorName}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    Type: {c.consultationType} • Status: {c.status}
                    {c.teleconsultSession ? ` • Session: ${c.teleconsultSession.sessionCode} (${c.teleconsultSession.techStatus})` : ""}
                  </div>
                </div>
              </div>
            ))
          )
        ) : tab === "referrals" ? (
          referrals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No patient referrals yet.</div>
          ) : (
            referrals.map((r) => (
              <div key={r.id} className="p-4 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#092B4C]">{r.patientName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#0878D1] text-[10px] font-extrabold uppercase">{r.status}</span>
                </div>
                <div className="text-xs text-slate-600">
                  From: {r.fromDoctorName} → To: <strong>{r.toTargetName}</strong> ({r.reasonSummary})
                </div>
              </div>
            ))
          )
        ) : tab === "prescriptions" ? (
          prescriptions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No synthetic prescriptions recorded yet (Clinician-only authoring).</div>
          ) : (
            prescriptions.map((rx) => (
              <div key={rx.id} className="p-4 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#092B4C]">{rx.patientName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#00A99D] text-[10px] font-extrabold uppercase">{rx.status} • v{rx.version}</span>
                </div>
                <div className="text-xs text-slate-600">
                  Clinician: {rx.clinicianName} • Summary: <span className="font-mono">{rx.medicationsSummary}</span>
                </div>
              </div>
            ))
          )
        ) : consents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No patient consent grants recorded. Private health records remain locked to patient owners and consented clinicians.
          </div>
        ) : (
          consents.map((c) => (
            <div key={c.id} className="p-4 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#092B4C]">Patient: {c.patientName}</span>
                <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#00A99D] text-[10px] font-extrabold uppercase">{c.status}</span>
              </div>
              <div className="text-xs text-slate-600">
                Consented Clinician: {c.granteeEmail || c.granteeUid} • Scope: <code>{c.scope}</code>
              </div>
            </div>
          ))
        )}
      </div>

      {aptOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateApt} className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Schedule Synthetic Appointment</h3>
              <button type="button" onClick={() => setAptOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <input required placeholder="Synthetic Patient Name *" value={aptForm.patientName} onChange={(e) => setAptForm({ ...aptForm, patientName: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <div className="grid grid-cols-2 gap-2">
                <input required type="date" value={aptForm.appointmentDate} onChange={(e) => setAptForm({ ...aptForm, appointmentDate: e.target.value })} className="px-3 py-2 border border-[#D6E7F3] rounded-xl" />
                <input required placeholder="Slot (e.g. 10:30)" value={aptForm.slotTime} onChange={(e) => setAptForm({ ...aptForm, slotTime: e.target.value })} className="px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              </div>
              <select value={aptForm.consultationType} onChange={(e) => setAptForm({ ...aptForm, consultationType: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white">
                <option value="in_person_opd">In-Person OPD</option>
                <option value="teleconsult">Teleconsultation (Simulated)</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAptOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">Schedule</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
