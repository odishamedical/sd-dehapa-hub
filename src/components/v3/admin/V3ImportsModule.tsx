"use client";

import React, { useCallback, useEffect, useState } from "react";
import { V3AdminRole } from "@/lib/v3AdminRoles";
import { V3_PROVIDER_CATEGORIES } from "@/lib/v3ProviderSchema";
import {
  ImportBatchSummary,
  StagedImportRecord,
} from "@/lib/v3BatchCSchema";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileCheck2,
  GitMerge,
  MapPin,
  Plus,
  Search,
  SkipForward,
  SlidersHorizontal,
  X,
  XCircle,
} from "lucide-react";

interface Props {
  role: V3AdminRole;
  assignedDistricts: string[];
  globalDistrict: string;
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string | null) => void;
}

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border border-amber-200",
  approved: "bg-teal-50 text-[#00A99D] border border-teal-200",
  rejected: "bg-rose-50 text-rose-700 border border-rose-200",
  skipped: "bg-slate-100 text-slate-600 border border-slate-200",
};

export default function V3ImportsModule({
  role,
  assignedDistricts,
  globalDistrict,
  authedFetch,
  onToast,
}: Props) {
  const [batches, setBatches] = useState<ImportBatchSummary[]>([]);
  const [records, setRecords] = useState<StagedImportRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [batchFilter, setBatchFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [q, setQ] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Review / Mapping Modal
  const [reviewing, setReviewing] = useState<StagedImportRecord | null>(null);
  const [mapForm, setMapForm] = useState({
    name: "",
    category: "Doctor",
    subCategory: "",
    country: "India",
    state: "Odisha",
    district: "",
    city: "",
    locality: "",
    pin: "",
    address: "",
    phone: "",
    registrationNumber: "",
    reviewNote: "",
    publishOnApprove: false,
    confirmMerge: false,
  });
  const [submitting, setSubmitting] = useState(false);

  // Custom Stage Modal
  const [stageOpen, setStageOpen] = useState(false);
  const [customRow, setCustomRow] = useState({
    sourceName: "Custom Synthetic Staging Batch",
    name: "",
    category: "Doctor",
    subCategory: "General Medicine",
    district: assignedDistricts[0] || "Sambalpur",
    city: "Sambalpur",
    phone: "",
    sourceId: "",
  });

  const loadImports = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (batchFilter !== "ALL") params.set("batchId", batchFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (globalDistrict !== "ALL") params.set("district", globalDistrict);
      if (duplicatesOnly) params.set("duplicatesOnly", "1");
      if (q.trim()) params.set("q", q.trim());

      const data = await authedFetch(`/api/v3/admin/imports?${params.toString()}`);
      setBatches(data.batches || []);
      setRecords(data.records || []);
    } catch (err: any) {
      onToast(err.message || "Failed to load import staging queue.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, batchFilter, statusFilter, globalDistrict, duplicatesOnly, q, onToast]);

  useEffect(() => {
    loadImports();
  }, [loadImports]);

  const handleSeedSyntheticBatch = async () => {
    setSubmitting(true);
    onToast(null);
    try {
      const res = await authedFetch("/api/v3/admin/imports", {
        method: "POST",
        body: JSON.stringify({ seedSynthetic: true }),
      });
      onToast(
        `Staged batch ${res.batchId} (${res.totalRecords} records, ${res.duplicateCount} potential duplicates flagged).`
      );
      await loadImports();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCustomStage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    onToast(null);
    try {
      const res = await authedFetch("/api/v3/admin/imports", {
        method: "POST",
        body: JSON.stringify({
          sourceName: customRow.sourceName,
          sourceType: "synthetic_manual",
          records: [customRow],
        }),
      });
      onToast(`Staged custom record in batch ${res.batchId}.`);
      setStageOpen(false);
      setCustomRow({ ...customRow, name: "", phone: "", sourceId: "" });
      await loadImports();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openReviewModal = (rec: StagedImportRecord) => {
    setReviewing(rec);
    setMapForm({
      name: rec.name,
      category: rec.category,
      subCategory: rec.subCategory || "",
      country: rec.country || "India",
      state: rec.state || "Odisha",
      district: rec.district || "",
      city: rec.city || "",
      locality: rec.locality || "",
      pin: rec.pin || "",
      address: rec.address || "",
      phone: rec.phone || "",
      registrationNumber: rec.registrationNumber || "",
      reviewNote: rec.reviewNote || "",
      publishOnApprove: false,
      confirmMerge: false,
    });
  };

  const handleReviewAction = async (
    action: "approve" | "reject" | "skip" | "update_mapping",
    resolution?: "create" | "merge"
  ) => {
    if (!reviewing) return;
    setSubmitting(true);
    onToast(null);
    try {
      const res = await authedFetch(`/api/v3/admin/imports/${reviewing.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...mapForm,
          action,
          resolution,
          mergeIntoProviderId: reviewing.duplicateMatch?.matchedProviderId,
        }),
      });
      if (action === "update_mapping") {
        onToast("Updated mapping and refreshed duplicate check.");
      } else {
        onToast(
          `Import record ${reviewing.name} → ${res.status}${
            res.providerId ? ` (Directory ID: ${res.providerId})` : ""
          }.`
        );
        setReviewing(null);
      }
      await loadImports();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#092B4C] flex items-center gap-2">
              <Database className="w-5 h-5 text-[#0878D1]" />
              Import Staging &amp; Deduplication ({records.length})
            </h2>
            <p className="text-xs text-slate-500">
              Stage external/synthetic records, detect duplicates, map geography &amp; category, and review before directory entry.
              {role === "district_manager" && ` Scoped to: ${assignedDistricts.join(", ")}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {process.env.NEXT_PUBLIC_DEHAPA_ENV === "staging" && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSeedSyntheticBatch}
                className="inline-flex items-center justify-center gap-1.5 bg-[#0878D1] hover:bg-[#092B4C] disabled:opacity-60 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Stage Synthetic Batch
              </button>
            )}
            <button
              type="button"
              onClick={() => setStageOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 bg-[#E8F4FD] hover:bg-[#D6E7F3] text-[#092B4C] text-xs font-bold px-3.5 py-2 rounded-xl transition cursor-pointer"
            >
              Custom Stage
            </button>
          </div>
        </div>

        {/* Batch Tracking Strip */}
        {batches.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setBatchFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                batchFilter === "ALL"
                  ? "bg-[#092B4C] text-white border-[#092B4C]"
                  : "bg-[#F3F8FC] text-[#092B4C] border-[#D6E7F3]"
              }`}
            >
              All Batches ({batches.length})
            </button>
            {batches.slice(0, 6).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBatchFilter(b.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                  batchFilter === b.id
                    ? "bg-[#0878D1] text-white border-[#0878D1]"
                    : "bg-white text-slate-700 border-[#D6E7F3] hover:bg-[#F3F8FC]"
                }`}
              >
                {b.sourceName} • {b.pendingCount}P / {b.duplicateCount}Dup
              </button>
            ))}
          </div>
        )}

        {/* Search + Mobile Filter Toggle */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="flex items-center gap-2 flex-1">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search staged name, district, phone, source ID..."
                className="w-full pl-9 pr-3 py-2 text-xs font-medium border border-[#D6E7F3] rounded-xl bg-[#F3F8FC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0878D1]"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D6E7F3] bg-[#F3F8FC] text-[#092B4C] text-xs font-bold shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0878D1]" />
              Advanced Filters
            </button>
          </div>

          <div
            className={`${
              mobileFiltersOpen ? "flex" : "hidden"
            } md:flex flex-wrap items-center gap-2`}
          >
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs font-semibold border border-[#D6E7F3] rounded-xl px-3 py-2 bg-white text-[#092B4C]"
            >
              <option value="ALL">All Statuses</option>
              <option value="pending">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="skipped">Skipped</option>
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={duplicatesOnly}
                onChange={(e) => setDuplicatesOnly(e.target.checked)}
              />
              Duplicates Only
            </label>
          </div>
        </div>
      </div>

      {/* Staged Queue Table / Mobile Cards */}
      <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-slate-500">
            Loading staging queue...
          </div>
        ) : records.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-2">
            <p>No staged import records match your filters.</p>
            <p className="text-[11px] text-slate-400">
              {process.env.NEXT_PUBLIC_DEHAPA_ENV === "staging"
                ? 'Click "Stage Synthetic Batch" above to load a test batch with deduplication checks.'
                : 'Use "Custom Stage" above to upload or stage provider records for deduplication review.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F3F8FC] border-b border-[#D6E7F3] text-[11px] font-extrabold text-[#092B4C] uppercase">
                    <th className="py-3 px-4">Staged Provider</th>
                    <th className="py-3 px-4">Mapping (Cat / Geo)</th>
                    <th className="py-3 px-4">Duplicate Check</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8F1F8] text-xs">
                  {records.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#F8FBFE]">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#092B4C]">{rec.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {rec.phone || "No phone"} • ID: {rec.sourceId}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#0878D1]">{rec.category}</div>
                        <div className="text-[11px] text-slate-600 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {rec.city}, {rec.district}, {rec.state}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {rec.duplicateMatch ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>
                              {rec.duplicateMatch.matchReason} → {rec.duplicateMatch.matchedProviderName}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A99D]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Unique candidate
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            STATUS_BADGE[rec.status] || STATUS_BADGE.pending
                          }`}
                        >
                          {rec.status}
                        </span>
                        {rec.createdProviderId && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            → {rec.createdProviderId}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openReviewModal(rec)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E8F4FD] hover:bg-[#0878D1] text-[#0878D1] hover:text-white text-[11px] font-bold transition cursor-pointer"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" /> Review &amp; Map
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[#E8F1F8]">
              {records.map((rec) => (
                <div key={rec.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#092B4C]">{rec.name}</div>
                      <div className="text-xs font-semibold text-[#0878D1]">
                        {rec.category} • {rec.district}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        STATUS_BADGE[rec.status] || STATUS_BADGE.pending
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                  {rec.duplicateMatch && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      Duplicate ({rec.duplicateMatch.matchReason}): {rec.duplicateMatch.matchedProviderName}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => openReviewModal(rec)}
                    className="w-full py-2 rounded-xl bg-[#E8F4FD] text-[#0878D1] text-xs font-bold cursor-pointer"
                  >
                    Review &amp; Map Record
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Review & Mapping Modal */}
      {reviewing && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between sticky top-0 z-10">
              <div>
                <h3 className="text-sm font-black">Review Staged Import Record</h3>
                <p className="text-[11px] text-[#7CE8DF]">
                  Batch: {reviewing.batchId} • Source: {reviewing.sourceId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewing(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {reviewing.duplicateMatch && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-amber-950 space-y-2.5">
                  <div className="font-extrabold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Duplicate Match Detected ({reviewing.duplicateMatch.matchReason})
                  </div>
                  <p className="text-[11px]">
                    Matches existing directory provider{" "}
                    <strong>{reviewing.duplicateMatch.matchedProviderName}</strong> (ID:{" "}
                    <code>{reviewing.duplicateMatch.matchedProviderId}</code>). Merge only fills empty contact/geography fields and preserves ownership, credentials, and legacy fields.
                  </p>
                  {reviewing.matchedProviderSnapshot && (
                    <div className="bg-white border border-amber-200 rounded-lg overflow-hidden">
                      <table className="w-full text-[11px] text-left border-collapse">
                        <thead>
                          <tr className="bg-amber-100/70 text-amber-950 font-extrabold">
                            <th className="py-1.5 px-2.5">Field</th>
                            <th className="py-1.5 px-2.5">Existing Directory</th>
                            <th className="py-1.5 px-2.5">Incoming Staged</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-amber-100">
                          {[
                            ["Name", reviewing.matchedProviderSnapshot.name, mapForm.name],
                            ["Category", reviewing.matchedProviderSnapshot.category, mapForm.category],
                            ["Sub-Category", reviewing.matchedProviderSnapshot.subCategory || "—", mapForm.subCategory || "—"],
                            ["Phone", reviewing.matchedProviderSnapshot.phone || "—", mapForm.phone || "—"],
                            ["Address", reviewing.matchedProviderSnapshot.address || "—", mapForm.address || "—"],
                            ["Locality / PIN", `${reviewing.matchedProviderSnapshot.locality || "—"} ${reviewing.matchedProviderSnapshot.pin || ""}`, `${mapForm.locality || "—"} ${mapForm.pin || ""}`],
                            ["Protected Status", `${reviewing.matchedProviderSnapshot.claimStatus} / ${reviewing.matchedProviderSnapshot.credentialStatus}`, "Preserved (never overwritten)"],
                          ].map(([lbl, ex, inc]) => (
                            <tr key={lbl}>
                              <td className="py-1 px-2.5 font-bold text-slate-700">{lbl}</td>
                              <td className="py-1 px-2.5 text-slate-700">{ex}</td>
                              <td className="py-1 px-2.5 text-[#092B4C]">{inc}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <label className="flex items-center gap-2 font-bold text-amber-950 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={mapForm.confirmMerge}
                      onChange={(e) =>
                        setMapForm({ ...mapForm, confirmMerge: e.target.checked })
                      }
                    />
                    I have compared existing vs. incoming values and confirm non-destructive merge.
                  </label>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">Provider Name</label>
                  <input
                    value={mapForm.name}
                    onChange={(e) => setMapForm({ ...mapForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">Category</label>
                  <select
                    value={mapForm.category}
                    onChange={(e) => setMapForm({ ...mapForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white"
                  >
                    {V3_PROVIDER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">Sub-Category / Specialty</label>
                  <input
                    value={mapForm.subCategory}
                    onChange={(e) => setMapForm({ ...mapForm, subCategory: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">Phone</label>
                  <input
                    value={mapForm.phone}
                    onChange={(e) => setMapForm({ ...mapForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">District</label>
                  <input
                    value={mapForm.district}
                    onChange={(e) => setMapForm({ ...mapForm, district: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">City</label>
                  <input
                    value={mapForm.city}
                    onChange={(e) => setMapForm({ ...mapForm, city: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">State / Country</label>
                  <div className="flex gap-2">
                    <input
                      value={mapForm.state}
                      onChange={(e) => setMapForm({ ...mapForm, state: e.target.value })}
                      className="w-1/2 px-3 py-2 border border-[#D6E7F3] rounded-xl"
                    />
                    <input
                      value={mapForm.country}
                      onChange={(e) => setMapForm({ ...mapForm, country: e.target.value })}
                      className="w-1/2 px-3 py-2 border border-[#D6E7F3] rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">Locality / PIN</label>
                  <div className="flex gap-2">
                    <input
                      value={mapForm.locality}
                      onChange={(e) => setMapForm({ ...mapForm, locality: e.target.value })}
                      placeholder="Locality"
                      className="w-2/3 px-3 py-2 border border-[#D6E7F3] rounded-xl"
                    />
                    <input
                      value={mapForm.pin}
                      onChange={(e) => setMapForm({ ...mapForm, pin: e.target.value })}
                      placeholder="PIN"
                      className="w-1/3 px-3 py-2 border border-[#D6E7F3] rounded-xl"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Reviewer Note</label>
                <input
                  value={mapForm.reviewNote}
                  onChange={(e) => setMapForm({ ...mapForm, reviewNote: e.target.value })}
                  placeholder="Reason for approval, merge, skip, or rejection..."
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>

              {!reviewing.duplicateMatch && (
                <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F3F8FC] border border-[#D6E7F3] font-bold text-[#092B4C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mapForm.publishOnApprove}
                    onChange={(e) =>
                      setMapForm({ ...mapForm, publishOnApprove: e.target.checked })
                    }
                  />
                  Publish to directory immediately on approval (default is Draft until verified)
                </label>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E8F1F8]">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleReviewAction("update_mapping")}
                  className="px-3 py-2 rounded-xl border border-[#D6E7F3] text-[#092B4C] font-bold hover:bg-[#F3F8FC] cursor-pointer"
                >
                  Save Mapping
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleReviewAction("skip")}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" /> Skip
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleReviewAction("reject")}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>

                  {reviewing.duplicateMatch ? (
                    <button
                      type="button"
                      disabled={
                        submitting ||
                        reviewing.status === "approved" ||
                        !mapForm.confirmMerge
                      }
                      onClick={() => handleReviewAction("approve", "merge")}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold cursor-pointer"
                    >
                      <GitMerge className="w-3.5 h-3.5" /> Merge into Existing
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting || reviewing.status === "approved"}
                      onClick={() => handleReviewAction("approve", "create")}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#00A99D] hover:bg-[#092B4C] disabled:opacity-50 text-white font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve to Directory
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Stage Modal */}
      {stageOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCustomStage}
            className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Stage Custom Synthetic Provider</h3>
              <button type="button" onClick={() => setStageOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#092B4C] mb-1">Provider Name *</label>
                <input
                  required
                  value={customRow.name}
                  onChange={(e) => setCustomRow({ ...customRow, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">Category</label>
                  <select
                    value={customRow.category}
                    onChange={(e) => setCustomRow({ ...customRow, category: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white"
                  >
                    {V3_PROVIDER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">District *</label>
                  <input
                    required
                    value={customRow.district}
                    onChange={(e) => setCustomRow({ ...customRow, district: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">City *</label>
                  <input
                    required
                    value={customRow.city}
                    onChange={(e) => setCustomRow({ ...customRow, city: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">Phone</label>
                  <input
                    value={customRow.phone}
                    onChange={(e) => setCustomRow({ ...customRow, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStageOpen(false)}
                  className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold"
                >
                  Stage Record
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
