"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  V3_PROVIDER_CATEGORIES,
  V3ProviderRecord,
  PublicationStatus,
  ClaimStatus,
  CredentialStatus,
} from "@/lib/v3ProviderSchema";
import { V3AdminRole } from "@/lib/v3AdminRoles";
import { districtsByState, indianStates } from "@/lib/locations";
import {
  CheckCircle2,
  Edit3,
  History,
  MapPin,
  Plus,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";

interface Props {
  role: V3AdminRole;
  assignedDistricts: string[];
  globalDistrict: string;
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string) => void;
}

const EMPTY_FORM = {
  name: "",
  category: "Doctor",
  subCategory: "",
  country: "India",
  state: "Odisha",
  district: "Sambalpur",
  city: "",
  locality: "",
  pin: "",
  address: "",
  phone: "",
  email: "",
  website: "",
  opdTimings: "",
  registrationNumber: "",
  publicationStatus: "draft" as PublicationStatus,
  claimStatus: "unclaimed" as ClaimStatus,
  credentialStatus: "unverified" as CredentialStatus,
  reason: "",
};

export default function V3ProviderDirectoryModule({
  role,
  assignedDistricts,
  globalDistrict,
  authedFetch,
  onToast,
}: Props) {
  const [providers, setProviders] = useState<V3ProviderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [pubFilter, setPubFilter] = useState("ALL");
  const [credFilter, setCredFilter] = useState("ALL");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Modal state
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [history, setHistory] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  // Soft delete modal
  const [deleteTarget, setDeleteTarget] = useState<V3ProviderRecord | null>(null);
  const [deleteReason, setDeleteReason] = useState("");

  const canCreateOrEdit = ["super_admin", "platform_admin", "district_manager"].includes(role);
  const canDelete = ["super_admin", "platform_admin"].includes(role);
  const canVerifyCredentials = ["super_admin", "platform_admin"].includes(role);

  const loadProviders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (categoryFilter !== "ALL") params.set("category", categoryFilter);
      if (globalDistrict !== "ALL") params.set("district", globalDistrict);
      if (pubFilter !== "ALL") params.set("publicationStatus", pubFilter);
      if (credFilter !== "ALL") params.set("credentialStatus", credFilter);
      if (includeDeleted) params.set("includeDeleted", "1");

      const data = await authedFetch(`/api/v3/admin/providers?${params.toString()}`);
      setProviders(data.providers || []);
    } catch (err: any) {
      onToast(err.message || "Failed to load providers.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, q, categoryFilter, globalDistrict, pubFilter, credFilter, includeDeleted, onToast]);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      district:
        role === "district_manager" && assignedDistricts.length > 0
          ? assignedDistricts[0]
          : globalDistrict !== "ALL"
          ? globalDistrict
          : "Sambalpur",
    });
    setEditingId(null);
    setHistory([]);
    setModalMode("create");
  };

  const openEdit = async (p: V3ProviderRecord) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      subCategory: p.subCategory,
      country: p.country || "India",
      state: p.state || "Odisha",
      district: p.district || "Sambalpur",
      city: p.city || "",
      locality: p.locality || "",
      pin: p.pin || "",
      address: p.address || "",
      phone: p.phone || "",
      email: p.email || "",
      website: p.website || "",
      opdTimings: p.opdTimings || "",
      registrationNumber: p.registrationNumber || "",
      publicationStatus: p.publicationStatus,
      claimStatus: p.claimStatus,
      credentialStatus: p.credentialStatus,
      reason: "",
    });
    setHistory([]);
    setModalMode("edit");
    try {
      const detail = await authedFetch(`/api/v3/admin/providers/${encodeURIComponent(p.id)}`);
      setHistory(detail.history || []);
    } catch {}
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modalMode === "create") {
        await authedFetch("/api/v3/admin/providers", {
          method: "POST",
          body: JSON.stringify(form),
        });
        onToast(`Created provider "${form.name}" (${form.category}) in ${form.district}.`);
      } else if (modalMode === "edit" && editingId) {
        await authedFetch(`/api/v3/admin/providers/${encodeURIComponent(editingId)}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
        onToast(`Updated provider "${form.name}" and logged change history.`);
      }
      setModalMode(null);
      await loadProviders();
    } catch (err: any) {
      onToast(err.message || "Failed to save provider.");
    } finally {
      setSaving(false);
    }
  };

  const handleSoftDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    try {
      await authedFetch(`/api/v3/admin/providers/${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
        body: JSON.stringify({ reason: deleteReason }),
      });
      onToast(`Soft-deleted "${deleteTarget.name}" (archived + audit logged).`);
      setDeleteTarget(null);
      setDeleteReason("");
      await loadProviders();
    } catch (err: any) {
      onToast(err.message || "Soft-delete failed.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter & Action Toolbar */}
      <section className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-[#092B4C]">
              Healthcare Provider Directory ({providers.length})
            </h2>
            <p className="text-xs text-slate-600">
              Supports all 14 DEHAPA categories with separated Publication, Claim &amp; Credential statuses.
              {role === "district_manager" && assignedDistricts.length > 0 && (
                <span className="ml-1 font-bold text-[#00A99D]">
                  Scoped to: {assignedDistricts.join(", ")}
                </span>
              )}
            </p>
          </div>
          {canCreateOrEdit && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 bg-[#0878D1] hover:bg-[#0665B2] text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Provider
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
          <div className="flex gap-2 md:col-span-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, specialty, city, phone..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D6E7F3] text-xs sm:text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D6E7F3] bg-[#F3F8FC] text-xs font-bold text-[#092B4C] shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0878D1]" />
              {mobileFiltersOpen ? "Hide Filters" : "Advanced Filters"}
            </button>
          </div>
          <div className={`${mobileFiltersOpen ? "grid" : "hidden"} md:grid grid-cols-1 md:grid-cols-3 md:col-span-3 gap-2.5`}>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="px-3 py-2 rounded-xl border border-[#D6E7F3] text-xs bg-white font-semibold"
            >
              <option value="ALL">All 14 Categories</option>
              {V3_PROVIDER_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={pubFilter}
              onChange={(e) => setPubFilter(e.target.value)}
              aria-label="Filter by publication status"
              className="px-3 py-2 rounded-xl border border-[#D6E7F3] text-xs bg-white font-semibold"
            >
              <option value="ALL">All Publication</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <select
              value={credFilter}
              onChange={(e) => setCredFilter(e.target.value)}
              aria-label="Filter by credential status"
              className="px-3 py-2 rounded-xl border border-[#D6E7F3] text-xs bg-white font-semibold"
            >
              <option value="ALL">All Credentials</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
              <option value="pending_review">Pending Review</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {canDelete && (
          <label className={`${mobileFiltersOpen ? "inline-flex" : "hidden"} md:inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer`}>
            <input
              type="checkbox"
              checked={includeDeleted}
              onChange={(e) => setIncludeDeleted(e.target.checked)}
              className="rounded border-slate-300"
            />
            Show soft-deleted / archived records
          </label>
        )}
      </section>

      {/* Provider Table (Desktop) & Cards (Mobile) */}
      <section className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-slate-500">
            Loading staging providers...
          </div>
        ) : providers.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-slate-600">
            No providers match your filters.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F3F8FC] text-[#092B4C] border-b border-[#D6E7F3]">
                    <th className="py-3 px-4 font-extrabold">Provider</th>
                    <th className="py-3 px-4 font-extrabold">Category</th>
                    <th className="py-3 px-4 font-extrabold">Geography</th>
                    <th className="py-3 px-4 font-extrabold">Publication</th>
                    <th className="py-3 px-4 font-extrabold">Ownership</th>
                    <th className="py-3 px-4 font-extrabold">Credentials</th>
                    <th className="py-3 px-4 font-extrabold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF3FA]">
                  {providers.map((p) => (
                    <tr key={p.id} className={p.isDeleted ? "bg-rose-50/40 opacity-75" : "hover:bg-[#F8FBFE]"}>
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-[#092B4C] text-sm">{p.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {p.subCategory || "General"} {p.phone ? `• ${p.phone}` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0878D1]">{p.category}</td>
                      <td className="py-3 px-4 text-slate-700">
                        <div className="font-semibold">{p.city}, {p.district}</div>
                        <div className="text-[11px] text-slate-500">{p.state}, {p.country}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            p.publicationStatus === "published"
                              ? "bg-teal-50 text-[#00A99D]"
                              : p.publicationStatus === "archived"
                              ? "bg-slate-200 text-slate-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {p.publicationStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#F3F8FC] text-[#092B4C]">
                          {p.claimStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {p.credentialStatus === "verified" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-50 text-rose-700 border border-rose-200">
                            <ShieldAlert className="w-3 h-3" /> {p.credentialStatus}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F4FD] text-[#0878D1] font-bold hover:bg-[#D6E7F3] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> {canCreateOrEdit ? "Edit" : "View"}
                        </button>
                        {canDelete && !p.isDeleted && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-bold hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[#EBF3FA]">
              {providers.map((p) => (
                <div key={p.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-black text-[#092B4C] text-sm">{p.name}</div>
                      <div className="text-xs font-bold text-[#0878D1]">{p.category}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        p.credentialStatus === "verified"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {p.credentialStatus}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#00A99D]" /> {p.city}, {p.district}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="flex-1 py-2 rounded-lg bg-[#E8F4FD] text-[#0878D1] text-xs font-bold"
                    >
                      {canCreateOrEdit ? "Edit / Details" : "View Details"}
                    </button>
                    {canDelete && !p.isDeleted && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="px-3 py-2 rounded-lg bg-rose-50 text-rose-700 text-xs font-bold"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Add / Edit / Detail Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#D6E7F3] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EBF3FA] pb-3">
              <h3 className="text-lg font-black text-[#092B4C]">
                {modalMode === "create" ? "Add Healthcare Provider" : `Provider Details • ${form.name}`}
              </h3>
              <button type="button" onClick={() => setModalMode(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#092B4C] mb-1">Provider / Facility Name *</label>
                  <input
                    required
                    disabled={!canCreateOrEdit}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#092B4C] mb-1">Category *</label>
                  <select
                    disabled={!canCreateOrEdit}
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm bg-white"
                  >
                    {V3_PROVIDER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#092B4C] mb-1">Specialty / Sub-Category</label>
                  <input
                    disabled={!canCreateOrEdit}
                    value={form.subCategory}
                    onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                    placeholder="e.g. Cardiology, Diagnostic Lab"
                    className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm"
                  />
                </div>
              </div>

              {/* Geography */}
              <div className="bg-[#F3F8FC] border border-[#D6E7F3] rounded-xl p-3.5 space-y-3">
                <div className="text-xs font-extrabold uppercase text-[#0878D1]">Geographic Classification</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold mb-1">Country</label>
                    <input
                      disabled={!canCreateOrEdit}
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D6E7F3] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">State</label>
                    <select
                      disabled={!canCreateOrEdit}
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D6E7F3] text-xs bg-white"
                    >
                      {indianStates.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">District *</label>
                    <select
                      disabled={!canCreateOrEdit}
                      value={form.district}
                      onChange={(e) => setForm({ ...form, district: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D6E7F3] text-xs bg-white"
                    >
                      {(districtsByState[form.state] || districtsByState["Odisha"] || []).map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">City *</label>
                    <input
                      required
                      disabled={!canCreateOrEdit}
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D6E7F3] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">Locality</label>
                    <input
                      disabled={!canCreateOrEdit}
                      value={form.locality}
                      onChange={(e) => setForm({ ...form, locality: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D6E7F3] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">PIN Code</label>
                    <input
                      disabled={!canCreateOrEdit}
                      value={form.pin}
                      onChange={(e) => setForm({ ...form, pin: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D6E7F3] text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* 3 Separate Trust & Publication Statuses */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#092B4C] mb-1">Publication Status</label>
                  <select
                    disabled={!canCreateOrEdit}
                    value={form.publicationStatus}
                    onChange={(e) => setForm({ ...form, publicationStatus: e.target.value as PublicationStatus })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-xs bg-white font-bold"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#092B4C] mb-1">Ownership Claim</label>
                  <select
                    disabled={!canCreateOrEdit}
                    value={form.claimStatus}
                    onChange={(e) => setForm({ ...form, claimStatus: e.target.value as ClaimStatus })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-xs bg-white font-bold"
                  >
                    <option value="unclaimed">Unclaimed</option>
                    <option value="pending">Pending</option>
                    <option value="claimed">Claimed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#092B4C] mb-1">Credential Verification</label>
                  <select
                    disabled={!canVerifyCredentials}
                    value={form.credentialStatus}
                    onChange={(e) => setForm({ ...form, credentialStatus: e.target.value as CredentialStatus })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-xs bg-white font-bold disabled:bg-slate-100"
                  >
                    <option value="unverified">Unverified</option>
                    <option value="pending_review">Pending Review</option>
                    <option value="verified">Verified</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#092B4C] mb-1">Phone</label>
                  <input
                    disabled={!canCreateOrEdit}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#092B4C] mb-1">Change Reason</label>
                  <input
                    disabled={!canCreateOrEdit}
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    placeholder="Reason for audit history"
                    className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm"
                  />
                </div>
              </div>

              {modalMode === "edit" && history.length > 0 && (
                <div className="bg-[#F3F8FC] border border-[#D6E7F3] rounded-xl p-3 space-y-1.5">
                  <div className="text-xs font-extrabold text-[#092B4C] flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#0878D1]" /> Change History
                  </div>
                  {history.slice(0, 5).map((h) => (
                    <div key={h.id} className="text-[11px] text-slate-600 flex justify-between gap-2">
                      <span>
                        <strong>v{h.version}</strong> {h.action} by {h.actorEmail}
                        {h.reason ? ` — ${h.reason}` : ""}
                      </span>
                      <span className="text-slate-400 shrink-0">
                        {h.createdAt ? new Date(h.createdAt).toLocaleDateString() : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {canCreateOrEdit && (
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 rounded-xl border border-[#D6E7F3] text-xs font-bold text-[#092B4C]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-[#0878D1] hover:bg-[#0665B2] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {saving ? "Saving..." : modalMode === "create" ? "Create Provider" : "Save Changes"}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Soft Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSoftDelete}
            className="bg-white border border-rose-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-black text-rose-800">Soft Delete Provider</h3>
            <p className="text-xs text-slate-600">
              Archiving <strong>{deleteTarget.name}</strong> sets <code>isDeleted = true</code> and{" "}
              <code>publicationStatus = &ldquo;archived&rdquo;</code> while preserving full audit history.
            </p>
            <div>
              <label className="block text-xs font-bold text-[#092B4C] mb-1">Deletion Reason *</label>
              <input
                required
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="e.g. Duplicate test listing"
                className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#D6E7F3] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Soft Delete
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
