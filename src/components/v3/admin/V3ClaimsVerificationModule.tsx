"use client";

import React, { useCallback, useEffect, useState } from "react";
import { V3AdminRole } from "@/lib/v3AdminRoles";
import { V3ProviderRecord } from "@/lib/v3ProviderSchema";
import {
  CredentialVerificationRecord,
  ProfileClaimRecord,
} from "@/lib/v3BatchCSchema";
import {
  Award,
  CheckCircle2,
  FileBadge2,
  Lock,
  MessageSquareMore,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";

interface Props {
  role: V3AdminRole;
  globalDistrict: string;
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string | null) => void;
}

const CLAIM_BADGE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border border-amber-200",
  approved: "bg-teal-50 text-[#00A99D] border border-teal-200",
  rejected: "bg-rose-50 text-rose-700 border border-rose-200",
  more_info_requested: "bg-sky-50 text-[#0878D1] border border-sky-200",
};

const VER_BADGE: Record<string, string> = {
  pending_review: "bg-amber-50 text-amber-800 border border-amber-200",
  verified: "bg-teal-50 text-[#00A99D] border border-teal-200",
  rejected: "bg-rose-50 text-rose-700 border border-rose-200",
  suspended: "bg-slate-200 text-slate-800 border border-slate-300",
};

export default function V3ClaimsVerificationModule({
  globalDistrict,
  authedFetch,
  onToast,
}: Props) {
  const [tab, setTab] = useState<"claims" | "verifications">("claims");
  const [claims, setClaims] = useState<ProfileClaimRecord[]>([]);
  const [verifications, setVerifications] = useState<CredentialVerificationRecord[]>([]);
  const [providers, setProviders] = useState<V3ProviderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Review modals
  const [activeClaim, setActiveClaim] = useState<ProfileClaimRecord | null>(null);
  const [activeVer, setActiveVer] = useState<CredentialVerificationRecord | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [verRegInput, setVerRegInput] = useState("");
  const [verSourceInput, setVerSourceInput] = useState("");
  const [verEvidenceInput, setVerEvidenceInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Create synthetic claim / verification modals
  const [newClaimOpen, setNewClaimOpen] = useState(false);
  const [newClaimForm, setNewClaimForm] = useState({
    providerId: "",
    applicantUid: "",
    applicantName: "Dr. Synthetic Claimant",
    applicantEmail: "claimant@dehapa-test.local",
    applicantPhone: "+91 90000 55501",
    relationship: "Owner",
    evidenceSummary: "Synthetic clinic letter & Aadhaar verification reference.",
  });

  const [newVerOpen, setNewVerOpen] = useState(false);
  const [newVerForm, setNewVerForm] = useState({
    providerId: "",
    professionalCategory: "Allopathy / NMC",
    registrationNumber: "OMR-SYN-9910",
    issuingCouncil: "Odisha Council of Medical Registration",
    evidenceRef: "staging-vault://synthetic-nmc-cert.pdf",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const distParam = globalDistrict !== "ALL" ? `district=${encodeURIComponent(globalDistrict)}` : "";
      const [claimsData, verData, provData] = await Promise.all([
        authedFetch(`/api/v3/admin/claims?${distParam}`),
        authedFetch(`/api/v3/admin/verifications?${distParam}`),
        authedFetch(`/api/v3/admin/providers?${distParam}`),
      ]);
      setClaims(claimsData.claims || []);
      setVerifications(verData.verifications || []);
      const provList = provData.providers || [];
      setProviders(provList);
      if (provList.length > 0) {
        setNewClaimForm((f) => ({ ...f, providerId: f.providerId || provList[0].id }));
        setNewVerForm((f) => ({ ...f, providerId: f.providerId || provList[0].id }));
      }
    } catch (err: any) {
      onToast(err.message || "Failed to load claims and verification queues.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, globalDistrict, onToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authedFetch("/api/v3/admin/claims", {
        method: "POST",
        body: JSON.stringify(newClaimForm),
      });
      onToast("Submitted synthetic profile claim for ownership review.");
      setNewClaimOpen(false);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authedFetch("/api/v3/admin/verifications", {
        method: "POST",
        body: JSON.stringify(newVerForm),
      });
      onToast("Queued professional credential verification case.");
      setNewVerOpen(false);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimDecision = async (action: "approve" | "reject" | "request_info") => {
    if (!activeClaim) return;
    setSubmitting(true);
    try {
      await authedFetch(`/api/v3/admin/claims/${activeClaim.id}`, {
        method: "PATCH",
        body: JSON.stringify({ action, reviewNote }),
      });
      onToast(
        `Claim for ${activeClaim.providerName} → ${action.toUpperCase()} (credential status remains separate).`
      );
      setActiveClaim(null);
      setReviewNote("");
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerDecision = async (action: "approve" | "reject" | "suspend") => {
    if (!activeVer) return;
    setSubmitting(true);
    try {
      await authedFetch(`/api/v3/admin/verifications/${activeVer.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          action,
          registrationNumber: verRegInput,
          verificationSource: verSourceInput,
          evidenceRef: verEvidenceInput,
          reviewNote,
        }),
      });
      onToast(`Credential verification for ${activeVer.providerName} → ${action.toUpperCase()}.`);
      setActiveVer(null);
      setReviewNote("");
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredClaims = claims.filter((c) => {
    if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      return (
        c.providerName.toLowerCase().includes(needle) ||
        c.applicantName.toLowerCase().includes(needle) ||
        c.applicantEmail.toLowerCase().includes(needle)
      );
    }
    return true;
  });

  const filteredVerifications = verifications.filter((v) => {
    if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      return (
        v.providerName.toLowerCase().includes(needle) ||
        v.registrationNumber.toLowerCase().includes(needle) ||
        v.issuingCouncil.toLowerCase().includes(needle)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header & Separated Workflow Tabs */}
      <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#092B4C] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#00A99D]" />
              Claims &amp; Credential Verification
            </h2>
            <p className="text-xs text-slate-500">
              Strict separation of Ownership Claims vs. Professional Credential Verification.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {tab === "claims" ? (
              process.env.NEXT_PUBLIC_DEHAPA_ENV === "staging" ? (
                <button
                  type="button"
                  onClick={() => setNewClaimOpen(true)}
                  className="inline-flex items-center gap-1.5 bg-[#0878D1] hover:bg-[#092B4C] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Stage Synthetic Claim
                </button>
              ) : null
            ) : (
              <button
                type="button"
                onClick={() => setNewVerOpen(true)}
                className="inline-flex items-center gap-1.5 bg-[#00A99D] hover:bg-[#092B4C] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Queue Credential Review
              </button>
            )}
          </div>
        </div>

        {/* Two Separated Workflow Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E8F1F8] pb-3">
          <button
            type="button"
            onClick={() => {
              setTab("claims");
              setStatusFilter("ALL");
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              tab === "claims"
                ? "bg-[#092B4C] text-white"
                : "bg-[#F3F8FC] text-[#092B4C] hover:bg-[#E8F4FD]"
            }`}
          >
            <UserCheck className="w-4 h-4 text-[#7CE8DF]" />
            Profile Claims ({claims.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("verifications");
              setStatusFilter("ALL");
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              tab === "verifications"
                ? "bg-[#092B4C] text-white"
                : "bg-[#F3F8FC] text-[#092B4C] hover:bg-[#E8F4FD]"
            }`}
          >
            <Award className="w-4 h-4 text-[#7CE8DF]" />
            Credential Verification ({verifications.length})
          </button>
        </div>

        <div className="bg-[#F3F8FC] border border-[#D6E7F3] rounded-xl px-3.5 py-2.5 text-[11px] text-[#092B4C] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#0878D1] shrink-0" />
          {tab === "claims" ? (
            <span>
              <strong>Ownership Guardrail:</strong> Approving a claim marks{" "}
              <code>claimStatus = claimed</code> only. It never grants{" "}
              <code>verified</code> professional credentials.
            </span>
          ) : (
            <span>
              <strong>Private Evidence Guardrail:</strong> Verification documents &amp; registration evidence stay restricted to authorized reviewers and are never exposed in public directory APIs.
            </span>
          )}
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={
                tab === "claims"
                  ? "Search provider, claimant name, email..."
                  : "Search provider, registration no., issuing council..."
              }
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#D6E7F3] rounded-xl bg-[#F3F8FC] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold border border-[#D6E7F3] rounded-xl px-3 py-2 bg-white text-[#092B4C]"
          >
            <option value="ALL">All Statuses</option>
            {tab === "claims" ? (
              <>
                <option value="pending">Pending</option>
                <option value="more_info_requested">More Info Requested</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </>
            ) : (
              <>
                <option value="pending_review">Pending Review</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
                <option value="suspended">Suspended</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Queue List */}
      <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-slate-500">
            Loading verification queues...
          </div>
        ) : tab === "claims" ? (
          filteredClaims.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No profile claims found. Click &ldquo;Stage Synthetic Claim&rdquo; to test ownership review.
            </div>
          ) : (
            <div className="divide-y divide-[#E8F1F8]">
              {filteredClaims.map((c) => (
                <div
                  key={c.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FBFE]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#092B4C]">{c.providerName}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          CLAIM_BADGE[c.status] || CLAIM_BADGE.pending
                        }`}
                      >
                        {c.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      Claimant: <strong>{c.applicantName}</strong> ({c.applicantEmail}) •{" "}
                      {c.relationship}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Evidence: {c.evidenceSummary}
                    </div>
                    {c.reviewerEmail && (
                      <div className="text-[10px] text-slate-400">
                        Reviewed by {c.reviewerEmail}
                        {c.reviewedAt ? ` on ${c.reviewedAt.slice(0, 10)}` : ""}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveClaim(c);
                      setReviewNote(c.reviewNote || "");
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#E8F4FD] hover:bg-[#0878D1] text-[#0878D1] hover:text-white text-xs font-bold transition shrink-0 cursor-pointer"
                  >
                    Review Claim
                  </button>
                </div>
              ))}
            </div>
          )
        ) : filteredVerifications.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No credential verification cases found. Click &ldquo;Queue Credential Review&rdquo; to test credential verification.
          </div>
        ) : (
          <div className="divide-y divide-[#E8F1F8]">
            {filteredVerifications.map((v) => (
              <div
                key={v.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FBFE]"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#092B4C]">{v.providerName}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        VER_BADGE[v.status] || VER_BADGE.pending_review
                      }`}
                    >
                      {v.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 font-semibold">
                    Reg No: <code>{v.registrationNumber}</code> • {v.professionalCategory}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Council: {v.issuingCouncil} • Ref: {v.evidenceRef}
                  </div>
                  {v.reviewerEmail && (
                    <div className="text-[10px] text-slate-400">
                      Reviewed by {v.reviewerEmail}
                      {v.reviewedAt ? ` on ${v.reviewedAt.slice(0, 10)}` : ""}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveVer(v);
                    setVerRegInput(v.registrationNumber);
                    setVerSourceInput(v.verificationSource || v.issuingCouncil || "");
                    setVerEvidenceInput(v.evidenceRef || "");
                    setReviewNote(v.reviewNote || "");
                  }}
                  className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-[#00A99D] text-[#00A99D] hover:text-white text-xs font-bold transition shrink-0 cursor-pointer"
                >
                  Verify Credentials
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Claim Review Modal */}
      {activeClaim && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Review Ownership Claim</h3>
              <button type="button" onClick={() => setActiveClaim(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F3F8FC] border border-[#D6E7F3] space-y-1">
                <div className="font-bold text-[#092B4C]">{activeClaim.providerName}</div>
                <div>
                  Applicant: <strong>{activeClaim.applicantName}</strong> ({activeClaim.applicantEmail})
                </div>
                <div>Evidence Ref (Private): {activeClaim.evidenceDocRef}</div>
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Review Note</label>
                <textarea
                  rows={2}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Verification note or info request details..."
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleClaimDecision("request_info")}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-50 text-[#0878D1] font-bold cursor-pointer"
                >
                  <MessageSquareMore className="w-3.5 h-3.5" /> Request Info
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleClaimDecision("reject")}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 font-bold cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleClaimDecision("approve")}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#00A99D] text-white font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve Ownership
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Credential Verification Review Modal */}
      {activeVer && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2">
                <FileBadge2 className="w-4 h-4 text-[#7CE8DF]" /> Verify Professional Credentials
              </h3>
              <button type="button" onClick={() => setActiveVer(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F3F8FC] border border-[#D6E7F3] space-y-1">
                <div className="font-bold text-[#092B4C]">{activeVer.providerName}</div>
                <div>Category: {activeVer.professionalCategory}</div>
                <div>Council: {activeVer.issuingCouncil}</div>
                <div>Private Evidence Ref: {activeVer.evidenceRef}</div>
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Registration Number *</label>
                <input
                  value={verRegInput}
                  onChange={(e) => setVerRegInput(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Verification Source *</label>
                <input
                  value={verSourceInput}
                  onChange={(e) => setVerSourceInput(e.target.value)}
                  placeholder="e.g., NMC Registry / Odisha Medical Council"
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Evidence Reference *</label>
                <input
                  value={verEvidenceInput}
                  onChange={(e) => setVerEvidenceInput(e.target.value)}
                  placeholder="e.g., staging-vault://cert.pdf"
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Review Note</label>
                <textarea
                  rows={2}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Council registry check note or suspension reason..."
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleVerDecision("suspend")}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-200 text-slate-800 font-bold cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" /> Suspend
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleVerDecision("reject")}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 font-bold cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleVerDecision("approve")}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#00A99D] text-white font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Verify
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stage Synthetic Claim Modal */}
      {newClaimOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitClaim}
            className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Stage Synthetic Profile Claim</h3>
              <button type="button" onClick={() => setNewClaimOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Provider *</label>
                <select
                  value={newClaimForm.providerId}
                  onChange={(e) => setNewClaimForm({ ...newClaimForm, providerId: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.district})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Authenticated Firebase UID *</label>
                <input
                  required
                  value={newClaimForm.applicantUid}
                  onChange={(e) => setNewClaimForm({ ...newClaimForm, applicantUid: e.target.value })}
                  placeholder="Verified Firebase Auth UID matching email"
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Applicant Name *</label>
                <input
                  required
                  value={newClaimForm.applicantName}
                  onChange={(e) => setNewClaimForm({ ...newClaimForm, applicantName: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Applicant Email *</label>
                <input
                  required
                  type="email"
                  value={newClaimForm.applicantEmail}
                  onChange={(e) => setNewClaimForm({ ...newClaimForm, applicantEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Evidence Summary</label>
                <input
                  value={newClaimForm.evidenceSummary}
                  onChange={(e) => setNewClaimForm({ ...newClaimForm, evidenceSummary: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setNewClaimOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">
                  Submit Claim
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Queue Credential Verification Modal */}
      {newVerOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitVerification}
            className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Queue Credential Verification</h3>
              <button type="button" onClick={() => setNewVerOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Provider *</label>
                <select
                  value={newVerForm.providerId}
                  onChange={(e) => setNewVerForm({ ...newVerForm, providerId: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.district})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Registration Number *</label>
                <input
                  required
                  value={newVerForm.registrationNumber}
                  onChange={(e) => setNewVerForm({ ...newVerForm, registrationNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Issuing Council</label>
                <input
                  value={newVerForm.issuingCouncil}
                  onChange={(e) => setNewVerForm({ ...newVerForm, issuingCouncil: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setNewVerOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-[#00A99D] text-white font-bold">
                  Queue Verification
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
