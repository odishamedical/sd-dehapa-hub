"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  Plus,
  Send,
  UserPlus,
  X,
} from "lucide-react";

interface Props {
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string | null) => void;
}

export default function V3InquiriesModule({ authedFetch, onToast }: Props) {
  const [tab, setTab] = useState<"inquiries" | "invitations">("inquiries");
  const [kindFilter, setKindFilter] = useState("ALL");
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newInqOpen, setNewInqOpen] = useState(false);
  const [inqForm, setInqForm] = useState({
    inquiryType: "patient_inquiry",
    contactName: "",
    contactPhone: "",
    district: "Sambalpur",
    subject: "",
    message: "",
    whatsappConsent: true,
    consentMethod: "portal_intake_form",
    consentScope: "inquiry_followup",
  });

  const [newInvOpen, setNewInvOpen] = useState(false);
  const [invForm, setInvForm] = useState({
    doctorName: "",
    specialty: "Cardiology",
    district: "Sambalpur",
    phone: "",
    whatsappConsent: true,
  });

  const [activeInq, setActiveInq] = useState<any>(null);
  const [assignEmail, setAssignEmail] = useState("");
  const [outreachMsg, setOutreachMsg] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (kindFilter !== "ALL") params.set("kind", kindFilter);
      const data = await authedFetch(`/api/v3/admin/inquiries?${params.toString()}`);
      setInquiries(data.inquiries || []);
      setInvitations(data.invitations || []);
    } catch (err: any) {
      onToast(err.message || "Failed to load inquiries & invitations.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, kindFilter, onToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateInq = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch("/api/v3/admin/inquiries", {
        method: "POST",
        body: JSON.stringify(inqForm),
      });
      onToast(`Logged ${inqForm.inquiryType.replace(/_/g, " ")} for ${inqForm.contactName}.`);
      setNewInqOpen(false);
      setInqForm({ ...inqForm, contactName: "", contactPhone: "", subject: "", message: "" });
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateInv = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authedFetch("/api/v3/admin/inquiries", {
        method: "POST",
        body: JSON.stringify({ recordKind: "invitation", ...invForm }),
      });
      onToast(`Staged synthetic doctor invite ${res.inviteCode} (not dispatched).`);
      setNewInvOpen(false);
      setInvForm({ ...invForm, doctorName: "", phone: "" });
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAssignFollowUp = async () => {
    if (!activeInq) return;
    setSaving(true);
    try {
      await authedFetch(`/api/v3/admin/inquiries/${activeInq.id}`, {
        method: "PATCH",
        body: JSON.stringify({ assignedToEmail: assignEmail, status: "in_progress" }),
      });
      onToast(`Assigned follow-up to ${assignEmail || "Unassigned"}.`);
      setActiveInq(null);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSimulatedOutreach = async () => {
    if (!activeInq) return;
    setSaving(true);
    try {
      await authedFetch(`/api/v3/admin/inquiries/${activeInq.id}`, {
        method: "PATCH",
        body: JSON.stringify({ action: "send_outreach", outreachMessage: outreachMsg }),
      });
      onToast("Recorded simulated consent-based WhatsApp outreach (no live message sent).");
      setOutreachMsg("");
      setActiveInq(null);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleWithdrawConsent = async () => {
    if (!activeInq) return;
    setSaving(true);
    try {
      await authedFetch(`/api/v3/admin/inquiries/${activeInq.id}`, {
        method: "PATCH",
        body: JSON.stringify({ action: "withdraw_consent" }),
      });
      onToast("WhatsApp consent withdrawn and logged to audit trail.");
      setActiveInq(null);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#092B4C] flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#0878D1]" />
              Inquiries, Invitations &amp; Outreach
            </h2>
            <p className="text-xs text-slate-500">
              Patient &amp; provider inquiries, doctor onboarding invitations, follow-up assignments &amp; consent-gated outreach.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setNewInvOpen(true)}
              className="inline-flex items-center gap-1.5 bg-[#E8F4FD] text-[#092B4C] text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Doctor Invite
            </button>
            <button
              type="button"
              onClick={() => setNewInqOpen(true)}
              className="inline-flex items-center gap-1.5 bg-[#0878D1] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Log Inquiry
            </button>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-[11px] text-amber-900 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>Manual Outreach Mode:</strong> Live WhatsApp dispatch is disabled (`whatsappLiveDispatchEnabled: false`). Outreach requires explicit opt-in consent and logs simulated/manual entries only.
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("inquiries")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                tab === "inquiries" ? "bg-[#092B4C] text-white" : "bg-[#F3F8FC] text-[#092B4C]"
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-[#7CE8DF]" /> Inquiries ({inquiries.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("invitations")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                tab === "invitations" ? "bg-[#092B4C] text-white" : "bg-[#F3F8FC] text-[#092B4C]"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-[#7CE8DF]" /> Onboarding Invites ({invitations.length})
            </button>
          </div>

          {tab === "inquiries" && (
            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
              className="text-xs font-semibold border border-[#D6E7F3] rounded-xl px-3 py-2 bg-white text-[#092B4C]"
            >
              <option value="ALL">All Inquiry Types</option>
              <option value="patient_inquiry">Patient Inquiries</option>
              <option value="provider_inquiry">Provider Inquiries</option>
            </select>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs divide-y divide-[#E8F1F8]">
        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-slate-500">Loading inquiries...</div>
        ) : tab === "inquiries" ? (
          inquiries.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No inquiries logged yet.</div>
          ) : (
            inquiries.map((inq) => (
              <div key={inq.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#E8F4FD] text-[#0878D1] text-[10px] font-extrabold uppercase">
                      {inq.inquiryType.replace(/_/g, " ")}
                    </span>
                    <span className="text-sm font-bold text-[#092B4C]">{inq.subject}</span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#00A99D] text-[10px] font-extrabold uppercase">
                      {inq.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {inq.contactName} ({inq.district}) • Assigned: {inq.assignedToEmail || "Unassigned"} • WhatsApp Consent:{" "}
                    <strong>{inq.whatsappConsent ? "Opted In" : "No Consent"}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveInq(inq);
                    setAssignEmail(inq.assignedToEmail || "");
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#E8F4FD] text-[#0878D1] text-xs font-bold shrink-0 cursor-pointer"
                >
                  Follow-up / Outreach
                </button>
              </div>
            ))
          )
        ) : invitations.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No onboarding invitations staged yet.</div>
        ) : (
          invitations.map((inv) => (
            <div key={inv.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#092B4C]">{inv.doctorName}</span>
                  <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0878D1] text-[10px] font-mono font-bold">
                    {inv.inviteCode}
                  </span>
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  {inv.specialty} • {inv.district} • Consent: {inv.whatsappConsent ? "Yes" : "No"}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Follow-up & Consent-Based Outreach Modal */}
      {activeInq && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Follow-Up &amp; Outreach: {activeInq.contactName}</h3>
              <button type="button" onClick={() => setActiveInq(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="space-y-2">
                <label className="block font-bold text-[#092B4C]">Assign Follow-Up Staff Email</label>
                <div className="flex gap-2">
                  <input value={assignEmail} onChange={(e) => setAssignEmail(e.target.value)} placeholder="staff@dehapa-test.local" className="flex-1 px-3 py-2 border border-[#D6E7F3] rounded-xl" />
                  <button type="button" disabled={saving} onClick={handleAssignFollowUp} className="px-3.5 py-2 rounded-xl bg-[#0878D1] text-white font-bold cursor-pointer">
                    Assign
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E8F1F8]">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-bold text-[#092B4C] flex items-center gap-1.5">
                    <MessageCircle className="w-4 h-4 text-[#00A99D]" />
                    Simulated WhatsApp Outreach ({activeInq.whatsappConsent ? "Consent Verified" : "Consent Missing/Withdrawn"})
                  </label>
                  {activeInq.whatsappConsent && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleWithdrawConsent}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px] cursor-pointer"
                    >
                      Withdraw Consent
                    </button>
                  )}
                </div>
                {activeInq.consentEvidence && (
                  <div className="bg-[#F3F8FC] border border-[#D6E7F3] rounded-xl p-2.5 text-[11px] text-slate-600 space-y-0.5">
                    <div><strong>Subject:</strong> {activeInq.consentEvidence.consentSubject || activeInq.contactName}</div>
                    <div><strong>Method:</strong> {activeInq.consentEvidence.consentMethod} • <strong>Scope:</strong> {activeInq.consentEvidence.consentScope}</div>
                    <div>
                      <strong>Given:</strong> {activeInq.consentEvidence.consentTimestamp || "N/A"}
                      {activeInq.consentEvidence.consentWithdrawnAt && (
                        <span className="text-rose-700 font-bold"> • Withdrawn: {activeInq.consentEvidence.consentWithdrawnAt}</span>
                      )}
                    </div>
                  </div>
                )}
                <textarea rows={2} value={outreachMsg} onChange={(e) => setOutreachMsg(e.target.value)} placeholder="Draft follow-up message (staging simulation only)..." className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
                <button type="button" disabled={saving || !activeInq.whatsappConsent} onClick={handleSimulatedOutreach} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00A99D] disabled:opacity-50 text-white font-bold cursor-pointer">
                  <Send className="w-3.5 h-3.5" /> Simulate Outreach Log
                </button>
              </div>

              {activeInq.communicationHistory?.length > 0 && (
                <div className="pt-2 border-t border-[#E8F1F8] space-y-1 max-h-32 overflow-y-auto">
                  <div className="font-bold text-[#092B4C]">Communication History</div>
                  {activeInq.communicationHistory.map((h: any, idx: number) => (
                    <div key={idx} className="text-[11px] text-slate-600 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-[#00A99D] shrink-0" />
                      <span>[{h.channel}] {h.note}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Inquiry Modal */}
      {newInqOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateInq} className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Log Synthetic Inquiry</h3>
              <button type="button" onClick={() => setNewInqOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <select value={inqForm.inquiryType} onChange={(e) => setInqForm({ ...inqForm, inquiryType: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white">
                <option value="patient_inquiry">Patient Inquiry</option>
                <option value="provider_inquiry">Provider Inquiry</option>
              </select>
              <input required placeholder="Contact Name *" value={inqForm.contactName} onChange={(e) => setInqForm({ ...inqForm, contactName: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <input required placeholder="Subject *" value={inqForm.subject} onChange={(e) => setInqForm({ ...inqForm, subject: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <label className="flex items-center gap-2 font-bold text-[#092B4C]">
                <input type="checkbox" checked={inqForm.whatsappConsent} onChange={(e) => setInqForm({ ...inqForm, whatsappConsent: e.target.checked })} />
                Explicit WhatsApp opt-in consent recorded
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setNewInqOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">Save</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* New Doctor Invite Modal */}
      {newInvOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateInv} className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Stage Doctor Onboarding Invite</h3>
              <button type="button" onClick={() => setNewInvOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <input required placeholder="Doctor Name *" value={invForm.doctorName} onChange={(e) => setInvForm({ ...invForm, doctorName: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <input required placeholder="Phone *" value={invForm.phone} onChange={(e) => setInvForm({ ...invForm, phone: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setNewInvOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">Create Invite</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
