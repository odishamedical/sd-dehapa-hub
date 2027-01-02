"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_WEBSITE_CONFIG,
  HealthLibraryItem,
  WebsiteControlConfig,
} from "@/lib/v3BatchDSchema";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  History,
  Layout,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";

interface Props {
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string | null) => void;
}

export default function V3WebsiteContentModule({ authedFetch, onToast }: Props) {
  const [tab, setTab] = useState<"website" | "library">("website");
  const [config, setConfig] = useState<WebsiteControlConfig>(DEFAULT_WEBSITE_CONFIG);
  const [publishedConfig, setPublishedConfig] = useState<WebsiteControlConfig | null>(null);
  const [siteHistory, setSiteHistory] = useState<any[]>([]);
  const [libraryItems, setLibraryItems] = useState<HealthLibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Health Library filter & modals
  const [libFilter, setLibFilter] = useState("ALL");
  const [newLibOpen, setNewLibOpen] = useState(false);
  const [newLib, setNewLib] = useState({
    itemType: "book",
    title: "",
    slug: "",
    authorName: "DEHAPA Medical Board",
    seoTitle: "",
    seoDescription: "",
  });
  const [editLib, setEditLib] = useState<HealthLibraryItem | null>(null);
  const [libHistory, setLibHistory] = useState<any[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [webData, libData] = await Promise.all([
        authedFetch("/api/v3/admin/website"),
        authedFetch("/api/v3/admin/library"),
      ]);
      if (webData.draft) setConfig(webData.draft);
      setPublishedConfig(webData.published || null);
      setSiteHistory(webData.history || []);
      setLibraryItems(libData.items || []);
    } catch (err: any) {
      onToast(err.message || "Failed to load Website & Content data.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, onToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const sorted = [...config.sections].sort((a, b) => a.order - b.order);
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    const tmp = sorted[idx];
    sorted[idx] = sorted[target];
    sorted[target] = tmp;
    const reordered = sorted.map((s, i) => ({ ...s, order: i + 1 }));
    setConfig({ ...config, sections: reordered });
  };

  const toggleSection = (id: string) => {
    setConfig({
      ...config,
      sections: config.sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
    });
  };

  const toggleMenu = (id: string) => {
    setConfig({
      ...config,
      navMenus: config.navMenus.map((m) => (m.id === id ? { ...m, visible: !m.visible } : m)),
    });
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const res = await authedFetch("/api/v3/admin/website", {
        method: "PATCH",
        body: JSON.stringify(config),
      });
      onToast(`Saved Website Control draft v${res.version} in staging.`);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePublishStaging = async () => {
    setSaving(true);
    try {
      const res = await authedFetch("/api/v3/admin/website", {
        method: "POST",
        body: JSON.stringify({ action: "publish" }),
      });
      onToast(`Published staging website configuration v${res.version} (live production site untouched).`);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSeedLibrary = async () => {
    setSaving(true);
    try {
      const res = await authedFetch("/api/v3/admin/library", {
        method: "POST",
        body: JSON.stringify({ seedSynthetic: true }),
      });
      onToast(`Seeded ${res.seeded} synthetic Health Library items.`);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateLibItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch("/api/v3/admin/library", {
        method: "POST",
        body: JSON.stringify(newLib),
      });
      onToast(`Created Health Library ${newLib.itemType}: ${newLib.title}`);
      setNewLibOpen(false);
      setNewLib({
        itemType: "book",
        title: "",
        slug: "",
        authorName: "DEHAPA Medical Board",
        seoTitle: "",
        seoDescription: "",
      });
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openLibEditor = async (item: HealthLibraryItem) => {
    setEditLib(item);
    try {
      const data = await authedFetch(`/api/v3/admin/library/${item.id}`);
      setLibHistory(data.history || []);
    } catch {
      setLibHistory([]);
    }
  };

  const handleUpdateLibItem = async (updates: Partial<HealthLibraryItem> & { rollbackHistoryId?: string }) => {
    if (!editLib) return;
    setSaving(true);
    try {
      await authedFetch(`/api/v3/admin/library/${editLib.id}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
      onToast(`Updated "${editLib.title}" and recorded version snapshot.`);
      setEditLib(null);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const sortedSections = [...config.sections].sort((a, b) => a.order - b.order);
  const sortedMenus = [...config.navMenus].sort((a, b) => a.order - b.order);
  const filteredLib = libraryItems.filter((i) => libFilter === "ALL" || i.itemType === libFilter);

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#092B4C] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#0878D1]" />
              Website Control &amp; Health Library
            </h2>
            <p className="text-xs text-slate-500">
              Manage homepage sections, layout configuration, and Health Library entries.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("website")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                tab === "website"
                  ? "bg-[#092B4C] text-white"
                  : "bg-[#F3F8FC] text-[#092B4C]"
              }`}
            >
              <Layout className="w-4 h-4 text-[#7CE8DF]" /> Website Control
            </button>
            <button
              type="button"
              onClick={() => setTab("library")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                tab === "library"
                  ? "bg-[#092B4C] text-white"
                  : "bg-[#F3F8FC] text-[#092B4C]"
              }`}
            >
              <BookOpen className="w-4 h-4 text-[#7CE8DF]" /> Health Library ({libraryItems.length})
            </button>
          </div>
        </div>

        <div className="bg-[#F3F8FC] border border-[#D6E7F3] rounded-xl px-3.5 py-2.5 text-[11px] text-[#092B4C] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#00A99D] shrink-0" />
          <span>
            <strong>Policy Guardrail:</strong> &ldquo;Claim This Listing&rdquo; is locked to{" "}
            <code>profile_page_only</code> and is never shown on homepage or directory listings.
          </span>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-[#D6E7F3] rounded-2xl p-8 text-center text-xs font-bold text-slate-500">
          Loading website configuration...
        </div>
      ) : tab === "website" ? (
        <div className="space-y-5">
          {/* Action Toolbar */}
          <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <span className="font-bold text-[#092B4C]">Draft v{config.version}</span>
              {publishedConfig && (
                <span className="ml-2 px-2 py-0.5 rounded-full bg-teal-50 text-[#00A99D] font-bold text-[10px]">
                  Published v{publishedConfig.version}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E8F4FD] text-[#0878D1] text-xs font-bold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Preview Layout
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0878D1] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handlePublishStaging}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00A99D] text-white text-xs font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Publish
              </button>
            </div>
          </div>

          {/* Homepage Sections Ordering & Visibility */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-black text-[#092B4C]">Homepage Sections (Order &amp; Visibility)</h3>
              <div className="space-y-2">
                {sortedSections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl border border-[#E8F1F8] bg-[#F8FBFE]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#092B4C] truncate">
                        {sec.order}. {sec.label}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{sec.title}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        className="p-1.5 rounded-lg border border-[#D6E7F3] bg-white hover:bg-[#E8F4FD] cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5 text-[#092B4C]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        className="p-1.5 rounded-lg border border-[#D6E7F3] bg-white hover:bg-[#E8F4FD] cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5 text-[#092B4C]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSection(sec.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          sec.visible
                            ? "bg-teal-50 text-[#00A99D] border border-teal-200"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        {sec.visible ? "Visible" : "Hidden"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Navigation Menu & SEO */}
            <div className="space-y-5">
              <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-black text-[#092B4C]">Top Navigation Menu Items</h3>
                <div className="space-y-2">
                  {sortedMenus.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E8F1F8] bg-[#F8FBFE]"
                    >
                      <div className="text-xs">
                        <span className="font-bold text-[#092B4C]">{m.label}</span>
                        <span className="ml-2 text-[11px] text-slate-500 font-mono">{m.href}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleMenu(m.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          m.visible
                            ? "bg-teal-50 text-[#00A99D]"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {m.visible ? "Shown" : "Hidden"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
                <h3 className="text-sm font-black text-[#092B4C]">Homepage SEO Metadata</h3>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">SEO Page Title</label>
                  <input
                    value={config.seo.title}
                    onChange={(e) =>
                      setConfig({ ...config, seo: { ...config.seo, title: e.target.value } })
                    }
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#092B4C] mb-1">Meta Description</label>
                  <textarea
                    rows={2}
                    value={config.seo.description}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        seo: { ...config.seo, description: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
                  />
                </div>
              </div>
            </div>
          </div>

          {siteHistory.length > 0 && (
            <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 text-xs space-y-2">
              <div className="font-black text-[#092B4C] flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#0878D1]" /> Recent Website Control Revisions
              </div>
              <div className="flex flex-wrap gap-2">
                {siteHistory.slice(0, 5).map((h) => (
                  <span
                    key={h.id}
                    className="px-2.5 py-1 rounded-lg bg-[#F3F8FC] border border-[#D6E7F3] text-[11px]"
                  >
                    v{h.version} • {h.action} ({h.actorEmail})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: HEALTH LIBRARY & SEO */
        <div className="space-y-4">
          <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {["ALL", "book", "chapter", "condition"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setLibFilter(t)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                    libFilter === t
                      ? "bg-[#092B4C] text-white"
                      : "bg-[#F3F8FC] text-[#092B4C]"
                  }`}
                >
                  {t === "ALL" ? "All Items" : `${t}s`}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {process.env.NEXT_PUBLIC_DEHAPA_ENV === "staging" && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSeedLibrary}
                  className="px-3 py-2 rounded-xl bg-[#E8F4FD] text-[#0878D1] text-xs font-bold cursor-pointer"
                >
                  Seed Synthetic Books/Conditions
                </button>
              )}
              <button
                type="button"
                onClick={() => setNewLibOpen(true)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#0878D1] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Library Item
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs divide-y divide-[#E8F1F8]">
            {filteredLib.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No Health Library items yet. Click &ldquo;Seed Synthetic Books/Conditions&rdquo; above.
              </div>
            ) : (
              filteredLib.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FBFE]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#E8F4FD] text-[#0878D1] text-[10px] font-extrabold uppercase">
                        {item.itemType}
                      </span>
                      <span className="text-sm font-bold text-[#092B4C]">{item.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          item.visibility === "show"
                            ? "bg-teal-50 text-[#00A99D]"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {item.visibility === "show" ? "Shown" : "Hidden"}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-bold uppercase">
                        {item.status} • {item.editorialApproval.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Author: {item.authorName} • Slug: <code>/v3/guides/{item.slug}</code> • v{item.version}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openLibEditor(item)}
                    className="px-3.5 py-2 rounded-xl bg-[#E8F4FD] hover:bg-[#0878D1] text-[#0878D1] hover:text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Manage / SEO / Rollback
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Staging Homepage Layout Preview</h3>
              <button type="button" onClick={() => setPreviewOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs max-h-[75vh] overflow-y-auto">
              <div className="p-2.5 rounded-xl bg-[#F3F8FC] border border-[#D6E7F3]">
                <strong>Visible Nav:</strong>{" "}
                {sortedMenus
                  .filter((m) => m.visible)
                  .map((m) => m.label)
                  .join(" • ")}
              </div>
              {sortedSections
                .filter((s) => s.visible)
                .map((s) => (
                  <div key={s.id} className="p-3 rounded-xl border border-[#D6E7F3]">
                    <div className="font-black text-[#092B4C]">{s.title}</div>
                    <div className="text-[11px] text-slate-500">{s.subtitle}</div>
                  </div>
                ))}
              <div className="text-[11px] text-[#00A99D] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Claim This Listing button excluded from homepage &amp; directory (profile pages only).
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Library Item Modal */}
      {newLibOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateLibItem}
            className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Add Health Library Item</h3>
              <button type="button" onClick={() => setNewLibOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <select
                value={newLib.itemType}
                onChange={(e) => setNewLib({ ...newLib, itemType: e.target.value })}
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white"
              >
                <option value="book">Medical Book</option>
                <option value="chapter">Book Chapter</option>
                <option value="condition">A–Z Health Condition</option>
              </select>
              <input
                required
                placeholder="Title *"
                value={newLib.title}
                onChange={(e) => setNewLib({ ...newLib, title: e.target.value })}
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
              />
              <input
                placeholder="Author / Editorial Board"
                value={newLib.authorName}
                onChange={(e) => setNewLib({ ...newLib, authorName: e.target.value })}
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
              />
              <input
                placeholder="SEO Title"
                value={newLib.seoTitle}
                onChange={(e) => setNewLib({ ...newLib, seoTitle: e.target.value })}
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setNewLibOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">
                  Create Draft
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Edit / Rollback Library Item Modal */}
      {editLib && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Manage: {editLib.title}</h3>
              <button type="button" onClick={() => setEditLib(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={editLib.visibility}
                  onChange={(e) =>
                    setEditLib({ ...editLib, visibility: e.target.value as "show" | "hide" })
                  }
                  className="px-2.5 py-2 border border-[#D6E7F3] rounded-xl bg-white font-bold"
                >
                  <option value="show">Show Publicly</option>
                  <option value="hide">Hide</option>
                </select>
                <select
                  value={editLib.status}
                  onChange={(e) =>
                    setEditLib({ ...editLib, status: e.target.value as "draft" | "published" })
                  }
                  className="px-2.5 py-2 border border-[#D6E7F3] rounded-xl bg-white font-bold"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
                <select
                  value={editLib.editorialApproval}
                  onChange={(e) =>
                    setEditLib({
                      ...editLib,
                      editorialApproval: e.target.value as any,
                    })
                  }
                  className="px-2.5 py-2 border border-[#D6E7F3] rounded-xl bg-white font-bold"
                >
                  <option value="pending">Pending Review</option>
                  <option value="approved">Approved</option>
                  <option value="changes_requested">Changes Requested</option>
                </select>
              </div>
              <input
                value={editLib.seoTitle}
                onChange={(e) => setEditLib({ ...editLib, seoTitle: e.target.value })}
                placeholder="SEO Title"
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
              />
              <textarea
                rows={2}
                value={editLib.seoDescription}
                onChange={(e) => setEditLib({ ...editLib, seoDescription: e.target.value })}
                placeholder="SEO Description"
                className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl"
              />
              {libHistory.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#E8F1F8]">
                  <div className="font-bold text-[#092B4C]">Version History &amp; Rollback</div>
                  {libHistory.slice(0, 3).map((h) => (
                    <div key={h.id} className="flex items-center justify-between bg-[#F3F8FC] px-2.5 py-1.5 rounded-lg">
                      <span>v{h.version} ({h.snapshot?.visibility}/{h.snapshot?.status})</span>
                      <button
                        type="button"
                        onClick={() => handleUpdateLibItem({ rollbackHistoryId: h.id })}
                        className="inline-flex items-center gap-1 text-[#0878D1] font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Rollback
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditLib(null)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    handleUpdateLibItem({
                      visibility: editLib.visibility,
                      status: editLib.status,
                      editorialApproval: editLib.editorialApproval,
                      seoTitle: editLib.seoTitle,
                      seoDescription: editLib.seoDescription,
                    })
                  }
                  className="px-4 py-2 rounded-xl bg-[#00A99D] text-white font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
