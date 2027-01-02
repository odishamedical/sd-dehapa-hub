"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdCampaignRecord } from "@/lib/v3BatchDSchema";
import {
  BarChart3,
  Calendar,
  Lock,
  Megaphone,
  PauseCircle,
  PlayCircle,
  Plus,
  X,
} from "lucide-react";

interface Props {
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string | null) => void;
}

export default function V3AdsModule({ authedFetch, onToast }: Props) {
  const [campaigns, setCampaigns] = useState<AdCampaignRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    campaignType: "banner",
    placementSlot: "home_top",
    sponsorName: "",
    sponsorId: "",
    adSenseUnitId: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "2027-12-31",
    status: "paused",
  });

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authedFetch("/api/v3/admin/ads");
      setCampaigns(data.campaigns || []);
    } catch (err: any) {
      onToast(err.message || "Failed to load ad campaigns.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, onToast]);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch("/api/v3/admin/ads", {
        method: "POST",
        body: JSON.stringify(form),
      });
      onToast(`Created campaign "${form.title}".`);
      setModalOpen(false);
      setForm({ ...form, title: "", sponsorName: "", sponsorId: "", adSenseUnitId: "" });
      await loadCampaigns();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (c: AdCampaignRecord) => {
    const nextStatus = c.status === "active" ? "paused" : "active";
    try {
      await authedFetch(`/api/v3/admin/ads/${c.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      onToast(`Campaign "${c.title}" → ${nextStatus.toUpperCase()}.`);
      await loadCampaigns();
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
              <Megaphone className="w-5 h-5 text-[#0878D1]" />
              Advertisement &amp; Promotion Manager ({campaigns.length})
            </h2>
            <p className="text-xs text-slate-500">
              Manage Ad Banners, AdSense placement slots, Featured Paid Provider listings, and sponsored schedules.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 bg-[#0878D1] hover:bg-[#092B4C] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Campaign / Slot
          </button>
        </div>

        <div className="bg-[#F3F8FC] border border-[#D6E7F3] rounded-xl px-3.5 py-2.5 text-[11px] text-[#092B4C] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#0878D1] shrink-0" />
          <span>
            <strong>Staging Mode:</strong> Live payments are disabled. Campaign scheduling and reporting run on synthetic staging metrics only.
          </span>
        </div>
      </div>

      <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs divide-y divide-[#E8F1F8]">
        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-slate-500">
            Loading campaigns...
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No campaigns configured yet. Click &ldquo;New Campaign / Slot&rdquo; to schedule a banner, AdSense slot, or featured provider.
          </div>
        ) : (
          campaigns.map((c) => (
            <div
              key={c.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FBFE]"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#E8F4FD] text-[#0878D1] text-[10px] font-extrabold uppercase">
                    {c.campaignType.replace(/_/g, " ")}
                  </span>
                  <span className="text-sm font-bold text-[#092B4C]">{c.title}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      c.status === "active"
                        ? "bg-teal-50 text-[#00A99D]"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
                <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
                  <span>
                    Sponsor: <strong>{c.sponsorName}</strong> ({c.sponsorId})
                  </span>
                  <span>Slot: <code>{c.placementSlot}</code></span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Calendar className="w-3.5 h-3.5" /> {c.startDate} → {c.endDate}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <BarChart3 className="w-3.5 h-3.5" /> {c.impressions} imp / {c.clicks} clicks
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleStatus(c)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                  c.status === "active"
                    ? "bg-amber-50 text-amber-800"
                    : "bg-teal-50 text-[#00A99D]"
                }`}
              >
                {c.status === "active" ? (
                  <>
                    <PauseCircle className="w-4 h-4" /> Pause
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-4 h-4" /> Activate
                  </>
                )}
              </button>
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
              <h3 className="text-sm font-black">Create Ad / Promotion Campaign</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <input
                required
                placeholder="Campaign Title *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.campaignType}
                  onChange={(e) => setForm({ ...form, campaignType: e.target.value })}
                  className="px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white"
                >
                  <option value="banner">Ad Banner</option>
                  <option value="adsense_slot">AdSense Slot</option>
                  <option value="featured_provider">Featured Provider</option>
                </select>
                <select
                  value={form.placementSlot}
                  onChange={(e) => setForm({ ...form, placementSlot: e.target.value })}
                  className="px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white"
                >
                  <option value="home_top">Homepage Top</option>
                  <option value="home_mid">Homepage Mid</option>
                  <option value="directory_sidebar">Directory Sidebar</option>
                  <option value="profile_footer">Profile Footer</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Sponsor Name *"
                  value={form.sponsorName}
                  onChange={(e) => setForm({ ...form, sponsorName: e.target.value })}
                  className="px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
                <input
                  placeholder="Sponsor ID (optional)"
                  value={form.sponsorId}
                  onChange={(e) => setForm({ ...form, sponsorId: e.target.value })}
                  className="px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="px-3 py-2 border border-[#D6E7F3] rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">
                  Save Campaign
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
