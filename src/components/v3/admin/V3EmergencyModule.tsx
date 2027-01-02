"use client";

import React, { useCallback, useEffect, useState } from "react";
import { V3AdminRole } from "@/lib/v3AdminRoles";
import { EmergencyListingRecord } from "@/lib/v3BatchDSchema";
import {
  AlertTriangle,
  Ambulance,
  CalendarCheck,
  MapPin,
  Phone,
  Plus,
  ShieldAlert,
  X,
} from "lucide-react";

interface Props {
  role: V3AdminRole;
  assignedDistricts: string[];
  globalDistrict: string;
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string | null) => void;
}

export default function V3EmergencyModule({
  role,
  assignedDistricts,
  globalDistrict,
  authedFetch,
  onToast,
}: Props) {
  const [listings, setListings] = useState<EmergencyListingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    serviceType: "ambulance",
    district: assignedDistricts[0] || "Sambalpur",
    city: "Sambalpur",
    serviceAreas: "Sambalpur, Burla, Hirakud",
    phone: "",
    contactVerifiedDate: new Date().toISOString().slice(0, 10),
    showOnHomepage: true,
  });

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (globalDistrict !== "ALL") params.set("district", globalDistrict);
      if (typeFilter !== "ALL") params.set("serviceType", typeFilter);
      const data = await authedFetch(`/api/v3/admin/emergency?${params.toString()}`);
      setListings(data.listings || []);
    } catch (err: any) {
      onToast(err.message || "Failed to load emergency directory.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, globalDistrict, typeFilter, onToast]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch("/api/v3/admin/emergency", {
        method: "POST",
        body: JSON.stringify(form),
      });
      onToast(`Added emergency listing "${form.name}".`);
      setModalOpen(false);
      setForm({ ...form, name: "", phone: "" });
      await loadListings();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleField = async (
    item: EmergencyListingRecord,
    patch: Partial<EmergencyListingRecord>
  ) => {
    try {
      await authedFetch(`/api/v3/admin/emergency/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      onToast(`Updated emergency listing "${item.name}".`);
      await loadListings();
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
              <Ambulance className="w-5 h-5 text-rose-600" />
              Emergency Directory Management ({listings.length})
            </h2>
            <p className="text-xs text-slate-500">
              Ambulances, Blood Banks, and 24x7 Emergency Contacts with contact verification dates and homepage visibility.
              {role === "district_manager" && ` Scoped to: ${assignedDistricts.join(", ")}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Emergency Listing
          </button>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-[11px] text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>Accuracy Policy:</strong> Real-time dispatch/bed availability is never claimed without a verified integration; all listings show direct phone verification dates.
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["ALL", "All Services"],
            ["ambulance", "Ambulance"],
            ["blood_bank", "Blood Banks"],
            ["emergency_contact", "Emergency Contacts"],
          ].map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => setTypeFilter(val)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                typeFilter === val
                  ? "bg-[#092B4C] text-white"
                  : "bg-[#F3F8FC] text-[#092B4C]"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs divide-y divide-[#E8F1F8]">
        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-slate-500">
            Loading emergency network...
          </div>
        ) : listings.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No emergency listings found. Click &ldquo;Add Emergency Listing&rdquo; to create an emergency entry.
          </div>
        ) : (
          listings.map((item) => (
            <div
              key={item.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FBFE]"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-extrabold uppercase">
                    {item.serviceType.replace(/_/g, " ")}
                  </span>
                  <span className="text-sm font-bold text-[#092B4C]">{item.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      item.status === "active"
                        ? "bg-teal-50 text-[#00A99D]"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {item.status}
                  </span>
                  {item.showOnHomepage && (
                    <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#0878D1] text-[10px] font-extrabold">
                      Homepage Strip
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-700 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-bold">
                    <Phone className="w-3.5 h-3.5 text-[#0878D1]" /> {item.phone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> {item.district} ({item.serviceAreas})
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <CalendarCheck className="w-3.5 h-3.5 text-[#00A99D]" /> Verified: {item.contactVerifiedDate}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    toggleField(item, { showOnHomepage: !item.showOnHomepage })
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#E8F4FD] text-[#0878D1] text-xs font-bold cursor-pointer"
                >
                  {item.showOnHomepage ? "Hide from Home" : "Show on Home"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleField(item, {
                      status: item.status === "active" ? "inactive" : "active",
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-[#092B4C] text-xs font-bold cursor-pointer"
                >
                  {item.status === "active" ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> Add Emergency Listing
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <select
                value={form.serviceType}
                onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white"
              >
                <option value="ambulance">Ambulance Service</option>
                <option value="blood_bank">Blood Bank</option>
                <option value="emergency_contact">Emergency Contact</option>
              </select>
              <input
                required
                placeholder="Service / Contact Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="District *"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
                <input
                  required
                  placeholder="Emergency Phone *"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <input
                placeholder="Service Areas (comma-separated)"
                value={form.serviceAreas}
                onChange={(e) => setForm({ ...form, serviceAreas: e.target.value })}
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
              />
              <label className="flex items-center gap-2 font-bold text-[#092B4C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showOnHomepage}
                  onChange={(e) => setForm({ ...form, showOnHomepage: e.target.checked })}
                />
                Feature in Homepage Emergency Strip
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">
                  Save Listing
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
