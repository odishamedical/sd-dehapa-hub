"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  SlidersHorizontal,
  ShieldCheck,
  Building2,
  CalendarCheck,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import seedDoctors from "@/data/seed_doctors.json";
import { V3_DEPARTMENTS, V3_HOSPITALS } from "@/data/v3Catalog";
import { getRealPhotoUrl } from "@/lib/avatar";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { V3DoctorCard } from "@/components/v3/V3DoctorCard";
import { fetchAllLiveDoctors, mergeHospitalDoctors } from "@/lib/v3FirestoreHospital";

const PAGE_SIZE = 12;

function DoctorsDirectoryInner() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const initialCity = searchParams.get("city") || "";

  const [query, setQuery] = useState(initialQ);
  const [cityFilter, setCityFilter] = useState(initialCity);
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
  const [selectedHospitals, setSelectedHospitals] = useState<string[]>([]);
  const [selectedDistricts, setSelectedDistricts] = useState<string[]>([]);
  const [onlyWithPhoto, setOnlyWithPhoto] = useState(false);
  const [onlyWithOpd, setOnlyWithOpd] = useState(false);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [sortBy, setSortBy] = useState<"photos" | "name">("photos");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [liveDoctors, setLiveDoctors] = useState<any[]>([]);
  const [openGroups, setOpenGroups] = useState({
    specialty: true,
    hospital: true,
    district: true,
    status: true,
  });

  useEffect(() => {
    let active = true;
    fetchAllLiveDoctors().then((docs) => {
      if (active && docs.length > 0) setLiveDoctors(docs);
    });
    return () => {
      active = false;
    };
  }, []);

  const allDoctors = useMemo(
    () => mergeHospitalDoctors(seedDoctors as any[], liveDoctors),
    [liveDoctors]
  );

  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    V3_DEPARTMENTS.slice(0, 12).forEach((dept) => {
      counts[dept.name] = allDoctors.filter((d) => {
        const sub = `${d.subCategory || ""} ${d.department || ""}`.toLowerCase();
        return dept.match.some((m) => sub.includes(m));
      }).length;
    });
    return counts;
  }, [allDoctors]);

  const districtOptions = useMemo(() => {
    const set = new Set<string>();
    allDoctors.forEach((d) => {
      if (d.city) {
        const parts = String(d.city).split(",").map((s) => s.trim()).filter(Boolean);
        parts.forEach((p) => set.add(p));
      }
    });
    return Array.from(set).slice(0, 6);
  }, [allDoctors]);

  const toggleItem = (setter: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setPage(1);
    setter((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const clearFilters = () => {
    setQuery("");
    setCityFilter("");
    setSelectedDepts([]);
    setSelectedHospitals([]);
    setSelectedDistricts([]);
    setOnlyWithPhoto(false);
    setOnlyWithOpd(false);
    setOnlyVerified(false);
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const c = cityFilter.trim().toLowerCase();

    const list = allDoctors.filter((d) => {
      if (q) {
        const hay = `${d.name} ${d.subCategory || ""} ${d.qualification || ""} ${d.designation || ""} ${d.city || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (c) {
        const loc = `${d.city || ""} ${d.state || ""}`.toLowerCase();
        if (!loc.includes(c)) return false;
      }
      if (selectedDepts.length > 0) {
        const sub = `${d.subCategory || ""} ${d.department || ""}`.toLowerCase();
        const matchesAny = selectedDepts.some((deptName) => {
          const deptObj = V3_DEPARTMENTS.find((x) => x.name === deptName);
          return deptObj ? deptObj.match.some((m) => sub.includes(m)) : sub.includes(deptName.toLowerCase());
        });
        if (!matchesAny) return false;
      }
      if (selectedHospitals.length > 0) {
        const slugs: string[] = Array.isArray(d.hospitalSlugs) ? d.hospitalSlugs : [];
        if (!selectedHospitals.some((s) => slugs.includes(s))) return false;
      }
      if (selectedDistricts.length > 0) {
        const loc = `${d.city || ""}`.toLowerCase();
        if (!selectedDistricts.some((dist) => loc.includes(dist.toLowerCase()))) return false;
      }
      if (onlyWithPhoto && !getRealPhotoUrl(d.image || d.profileImage)) return false;
      if (onlyWithOpd && !d.opdTimings) return false;
      if (onlyVerified && !d.verifiedByDoctor) return false;
      return true;
    });

    if (sortBy === "photos") {
      return [...list].sort((a, b) => {
        const aHas = getRealPhotoUrl(a.image || a.profileImage) ? 1 : 0;
        const bHas = getRealPhotoUrl(b.image || b.profileImage) ? 1 : 0;
        if (bHas !== aHas) return bHas - aHas;
        return (a.name || "").localeCompare(b.name || "");
      });
    }
    return [...list].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [query, cityFilter, selectedDepts, selectedHospitals, selectedDistricts, onlyWithPhoto, onlyWithOpd, onlyVerified, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pagedDoctors = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasActiveFilters =
    Boolean(query.trim() || cityFilter.trim()) ||
    selectedDepts.length > 0 ||
    selectedHospitals.length > 0 ||
    selectedDistricts.length > 0 ||
    onlyWithPhoto ||
    onlyWithOpd ||
    onlyVerified;

  const FilterPanel = (
    <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="font-black text-[#092B4C] text-base">Filter Doctors</h2>
        <button
          type="button"
          onClick={clearFilters}
          className="text-xs font-bold text-[#0878D1] hover:underline cursor-pointer"
        >
          Clear All
        </button>
      </div>

      {/* Collapsible: Specialty */}
      <div>
        <button
          type="button"
          onClick={() => setOpenGroups((g) => ({ ...g, specialty: !g.specialty }))}
          className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#092B4C] mb-3 cursor-pointer"
        >
          <span>Specialty / Department</span>
          {openGroups.specialty ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openGroups.specialty && (
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {V3_DEPARTMENTS.slice(0, 12).map((dept) => (
              <label key={dept.slug} className="flex items-center justify-between gap-2 py-0.5 text-[13.5px] font-medium text-[#102A43] cursor-pointer">
                <span className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedDepts.includes(dept.name)}
                    onChange={() => toggleItem(setSelectedDepts, dept.name)}
                    className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
                  />
                  <span className="truncate">{dept.name}</span>
                </span>
                <span className="text-xs text-[#52677D] shrink-0">({deptCounts[dept.name] || 0})</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible: Hospital */}
      <div className="border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setOpenGroups((g) => ({ ...g, hospital: !g.hospital }))}
          className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#092B4C] mb-3 cursor-pointer"
        >
          <span>Hospital / Affiliation</span>
          {openGroups.hospital ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openGroups.hospital && (
          <div className="space-y-2.5">
            {V3_HOSPITALS.map((h) => (
              <label key={h.slug} className="flex items-center gap-2.5 py-0.5 text-[13.5px] font-medium text-[#102A43] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedHospitals.includes(h.slug)}
                  onChange={() => toggleItem(setSelectedHospitals, h.slug)}
                  className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
                />
                <span>{h.name}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible: District / City */}
      <div className="border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setOpenGroups((g) => ({ ...g, district: !g.district }))}
          className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#092B4C] mb-3 cursor-pointer"
        >
          <span>City / District (Odisha)</span>
          {openGroups.district ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openGroups.district && (
          <div className="space-y-2.5">
            {districtOptions.map((dist) => (
              <label key={dist} className="flex items-center gap-2.5 py-0.5 text-[13.5px] font-medium text-[#102A43] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedDistricts.includes(dist)}
                  onChange={() => toggleItem(setSelectedDistricts, dist)}
                  className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
                />
                <span>{dist}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible: Profile & OPD */}
      <div className="border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setOpenGroups((g) => ({ ...g, status: !g.status }))}
          className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#092B4C] mb-3 cursor-pointer"
        >
          <span>OPD &amp; Profile Status</span>
          {openGroups.status ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openGroups.status && (
          <div className="space-y-2.5">
            <label className="flex items-center gap-2.5 py-0.5 text-[13.5px] font-medium text-[#102A43] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyWithPhoto}
                onChange={(e) => {
                  setPage(1);
                  setOnlyWithPhoto(e.target.checked);
                }}
                className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
              />
              <span>Profiles with Photos</span>
            </label>
            <label className="flex items-center gap-2.5 py-0.5 text-[13.5px] font-medium text-[#102A43] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyWithOpd}
                onChange={(e) => {
                  setPage(1);
                  setOnlyWithOpd(e.target.checked);
                }}
                className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
              />
              <span>Published OPD Schedule</span>
            </label>
            <label className="flex items-center gap-2.5 py-0.5 text-[13.5px] font-medium text-[#102A43] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyVerified}
                onChange={(e) => {
                  setPage(1);
                  setOnlyVerified(e.target.checked);
                }}
                className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
              />
              <span>Verified by Doctor</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav active="doctors" breadcrumbs={[{ label: "Doctors" }]} />

      {/* Sky-Blue Directory Hero */}
      <section className="bg-gradient-to-br from-[#e0f2fe] via-[#bae6fd]/50 to-[#f0f9ff] border-b border-sky-200/70">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <h1 className="text-3xl md:text-5xl font-black text-[#092B4C] leading-tight">
                <span className="text-[#0878D1]">Doctors</span> Directory
              </h1>
              <p className="text-sm md:text-[15px] text-[#52677D] mt-2.5 leading-relaxed">
                Find and connect with doctors from medical colleges, multispecialty hospitals, and regional healthcare centres across Odisha.
              </p>
            </div>

            <div className="lg:col-span-4 flex justify-center">
              <img
                src="/v3/doctors-trio-hero.jpg"
                alt="Doctors Directory"
                className="w-full max-w-sm h-44 object-cover object-top rounded-2xl mix-blend-multiply"
              />
            </div>

            <div className="lg:col-span-3 space-y-2 hidden sm:block">
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#00A99D] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Verified &amp; Institutional</div>
                  <div className="text-xs text-[#52677D]">Medical college &amp; hospital listings</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <CalendarCheck className="w-5 h-5 text-[#0878D1] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">OPD &amp; Helpdesk</div>
                  <div className="text-xs text-[#52677D]">Published OPD &amp; inquiry support</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Multi-Hospital Network</div>
                  <div className="text-xs text-[#52677D]">227+ listed doctors across Odisha</div>
                </div>
              </div>
            </div>
          </div>

          {/* Unified Search Input with Prominent Blue Search Button */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
            }}
            className="mt-4 bg-white border border-[#C9E2F5] rounded-2xl p-2 shadow-lg grid grid-cols-1 md:grid-cols-12 gap-2"
          >
            <div className="md:col-span-6 relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search doctor by name, specialty, qualification..."
                className="w-full pl-10 pr-3 py-2.5 text-sm text-[#102A43] rounded-xl focus:outline-none"
              />
            </div>
            <div className="md:col-span-4 relative flex items-center border-t md:border-t-0 md:border-l border-slate-200">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5" />
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => {
                  setCityFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="City / District (e.g. Burla, Sambalpur)"
                className="w-full pl-10 pr-3 py-2.5 text-sm text-[#102A43] rounded-xl focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="md:col-span-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-sm py-2.5 px-5 rounded-xl transition cursor-pointer shadow-sm"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Main Directory Grid */}
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-4">{FilterPanel}</aside>

          {/* Results Column */}
          <div className="lg:col-span-9 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#D6E7F3] rounded-[14px] px-4 py-3 shadow-[0_4px_14px_rgba(9,43,76,0.05)]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-3 py-2 rounded-lg"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
                </button>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-[#092B4C]">
                    Explore {filtered.length} Healthcare Professionals
                  </h2>
                  <p className="text-xs text-[#52677D] mt-0.5">
                    Find doctors by specialty, hospital and location.
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#52677D]">
                <span>Sort By:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "photos" | "name")}
                  className="border border-[#D6E7F3] rounded-lg px-3 py-1.5 text-xs font-bold text-[#092B4C] bg-white"
                >
                  <option value="photos">Profiles with Photos First</option>
                  <option value="name">Name (A–Z)</option>
                </select>
              </label>
            </div>

            {/* Active Removable Filter Chips */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2">
                {selectedDepts.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => toggleItem(setSelectedDepts, dept)}
                    className="inline-flex items-center gap-1 bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-3 py-1 rounded-full cursor-pointer"
                  >
                    {dept} <X className="w-3.5 h-3.5" />
                  </button>
                ))}
                {selectedHospitals.map((slug) => {
                  const hName = V3_HOSPITALS.find((h) => h.slug === slug)?.name || slug;
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => toggleItem(setSelectedHospitals, slug)}
                      className="inline-flex items-center gap-1 bg-[#EAF8F5] text-[#00A99D] border border-[#BCE8DF] text-xs font-bold px-3 py-1 rounded-full cursor-pointer"
                    >
                      {hName} <X className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
                {selectedDistricts.map((dist) => (
                  <button
                    key={dist}
                    type="button"
                    onClick={() => toggleItem(setSelectedDistricts, dist)}
                    className="inline-flex items-center gap-1 bg-[#EEF3FF] text-[#092B4C] border border-[#D4DFFC] text-xs font-bold px-3 py-1 rounded-full cursor-pointer"
                  >
                    {dist} <X className="w-3.5 h-3.5" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-bold text-[#0878D1] hover:underline px-2 cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}

            {pagedDoctors.length === 0 ? (
              <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-10 text-center shadow-[0_4px_14px_rgba(9,43,76,0.05)]">
                <p className="text-base font-bold text-[#092B4C]">No matching doctors found</p>
                <p className="text-xs text-[#52677D] mt-1">Try clearing filters or searching another specialty.</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 bg-[#0878D1] text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              /* 2 wider cards per row on desktop (1 per row on mobile) so names, qualifications & OPD never truncate */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
                {pagedDoctors.map((docItem) => (
                  <V3DoctorCard key={docItem.id} docItem={docItem} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-[10px] border border-[#D6E7F3] bg-white text-xs font-bold text-[#092B4C] disabled:opacity-40 cursor-pointer"
                >
                  &larr; Prev
                </button>
                <span className="text-xs font-bold text-[#52677D] px-2">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-4 py-2 rounded-[10px] border border-[#D6E7F3] bg-white text-xs font-bold text-[#092B4C] disabled:opacity-40 cursor-pointer"
                >
                  Next &rarr;
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end lg:hidden">
          <div className="w-full max-w-xs bg-[#F3F8FC] h-full overflow-y-auto p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-black text-[#092B4C]">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-lg bg-white border border-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}

      <V3MobileBottomNav active="doctors" />
    </div>
  );
}

export default function V3DoctorsDirectoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FC]" />}>
      <DoctorsDirectoryInner />
    </Suspense>
  );
}
