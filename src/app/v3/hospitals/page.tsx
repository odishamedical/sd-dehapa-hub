"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  Building2,
  BedDouble,
  Stethoscope,
  LayoutGrid,
  ShieldCheck,
  SlidersHorizontal,
  X,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from "lucide-react";
import { V3_HOSPITALS, getDoctorsForHospital, V3Hospital } from "@/data/v3Catalog";
import { fetchPublishedBatchEHospitals, mapBatchEHospitalToV3 } from "@/lib/v3PublicHospitalClient";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";

function HospitalsDirectoryInner() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [cityFilter, setCityFilter] = useState(searchParams.get("city") || "");
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedDistricts, setSelectedDistricts] = useState<string[]>([]);
  const [firestoreHospitals, setFirestoreHospitals] = useState<V3Hospital[]>([]);
  const [batchEHospitals, setBatchEHospitals] = useState<V3Hospital[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({ type: true, district: true });

  useEffect(() => {
    fetchPublishedBatchEHospitals().then((list) => {
      if (list.length > 0) {
        setBatchEHospitals(list.map(mapBatchEHospitalToV3));
      }
    });

    const fetchLive = async () => {
      try {
        const { collection, getDocs, query: fsQuery } = await import("firebase/firestore");
        const { db } = await import("@/lib/firebase");
        const snap = await getDocs(fsQuery(collection(db, "directory")));
        const knownSlugs = new Set(V3_HOSPITALS.map((h) => h.slug));
        const live: V3Hospital[] = [];

        snap.docs.forEach((d) => {
          const data: any = d.data();
          const cat = (data.category || "").toLowerCase();
          const role = (data.role || "").toLowerCase();
          const isHosp = ["hospital", "clinic", "nursing home", "maternity", "health center"].includes(cat) || ["hospital", "clinic"].includes(role);
          const isLive = data.isPublic !== false && data.isPublished !== false && data.adminLocked !== true;
          if (!isHosp || !isLive || knownSlugs.has(d.id)) return;

          live.push({
            slug: d.id,
            name: data.name || data.clinicName || "Healthcare Center",
            shortName: data.name || "Healthcare Center",
            type: data.subCategory || "Corporate Hospital",
            city: data.city || "Odisha",
            district: data.district || data.city || "Odisha",
            state: data.state || "Odisha",
            address: data.address || `${data.city || "Odisha"}, India`,
            image: data.image || "/v3/hospitals-directory-hero.jpg",
            beds: data.totalBeds ? `${data.totalBeds} Beds` : "Multispeciality",
            deptCountLabel: data.departments?.length ? `${data.departments.length}+ Depts` : "Multi-Dept",
            doctorCountLabel: "Verified Team",
            about: data.about || "Registered hospital partner on DEHAPA.",
            highlights: Array.isArray(data.facilities) && data.facilities.length > 0 ? data.facilities.slice(0, 3) : ["In-Person OPD", "Helpdesk Support"],
          });
        });
        if (live.length > 0) setFirestoreHospitals(live);
      } catch {
        // fallback cleanly to V3_HOSPITALS
      }
    };
    fetchLive();
  }, []);

  const allHospitals = useMemo(() => {
    const seen = new Set(V3_HOSPITALS.map((h) => h.slug));
    const combined = [...V3_HOSPITALS];
    for (const bh of batchEHospitals) {
      if (!seen.has(bh.slug)) {
        seen.add(bh.slug);
        combined.push(bh);
      }
    }
    for (const fh of firestoreHospitals) {
      if (!seen.has(fh.slug)) {
        seen.add(fh.slug);
        combined.push(fh);
      }
    }
    return combined;
  }, [batchEHospitals, firestoreHospitals]);

  const typeOptions = useMemo(() => {
    return Array.from(new Set(allHospitals.map((h) => h.type)));
  }, [allHospitals]);

  const districtOptions = useMemo(() => {
    return Array.from(new Set(allHospitals.map((h) => h.district).filter(Boolean)));
  }, [allHospitals]);

  const toggleItem = (setter: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setter((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const clearFilters = () => {
    setQuery("");
    setCityFilter("");
    setSelectedTypes([]);
    setSelectedDistricts([]);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const c = cityFilter.trim().toLowerCase();

    return allHospitals.filter((h) => {
      if (q) {
        const hay = `${h.name} ${h.type} ${h.address} ${h.highlights.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (c) {
        const loc = `${h.city} ${h.district} ${h.state} ${h.address}`.toLowerCase();
        if (!loc.includes(c)) return false;
      }
      if (selectedTypes.length > 0 && !selectedTypes.includes(h.type)) return false;
      if (selectedDistricts.length > 0 && !selectedDistricts.includes(h.district)) return false;
      return true;
    });
  }, [allHospitals, query, cityFilter, selectedTypes, selectedDistricts]);

  const hasActiveFilters = Boolean(query.trim() || cityFilter.trim()) || selectedTypes.length > 0 || selectedDistricts.length > 0;

  const FilterPanel = (
    <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="font-black text-[#092B4C] text-base">Filter Hospitals</h2>
        <button type="button" onClick={clearFilters} className="text-xs font-bold text-[#0878D1] hover:underline cursor-pointer">
          Clear All
        </button>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setOpenGroups((g) => ({ ...g, type: !g.type }))}
          className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#092B4C] mb-3 cursor-pointer"
        >
          <span>Hospital Type</span>
          {openGroups.type ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openGroups.type && (
          <div className="space-y-2.5">
            {typeOptions.map((t) => (
              <label key={t} className="flex items-center gap-2.5 py-0.5 text-[13.5px] font-medium text-[#102A43] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedTypes.includes(t)}
                  onChange={() => toggleItem(setSelectedTypes, t)}
                  className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
                />
                <span>{t}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setOpenGroups((g) => ({ ...g, district: !g.district }))}
          className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#092B4C] mb-3 cursor-pointer"
        >
          <span>District / City</span>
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
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav active="hospitals" breadcrumbs={[{ label: "Hospitals" }]} />

      {/* Sky-Blue Directory Hero */}
      <section className="bg-gradient-to-br from-[#e0f2fe] via-[#bae6fd]/50 to-[#f0f9ff] border-b border-sky-200/70">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <h1 className="text-3xl md:text-5xl font-black text-[#092B4C] leading-tight">
                <span className="text-[#0878D1]">Hospitals</span> Directory
              </h1>
              <p className="text-sm md:text-[15px] text-[#52677D] mt-2.5 leading-relaxed">
                Explore leading medical college hospitals, multispecialty centres, and partner healthcare hubs across Odisha.
              </p>
            </div>

            <div className="lg:col-span-4 flex justify-center">
              <img
                src="/v3/hospitals-directory-hero.jpg"
                alt="Hospitals Directory"
                className="w-full max-w-sm h-44 object-cover rounded-2xl mix-blend-multiply"
              />
            </div>

            <div className="lg:col-span-3 space-y-2 hidden sm:block">
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-[#0878D1] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Multi-Specialty Care</div>
                  <div className="text-xs text-[#52677D]">Medical colleges &amp; corporate hubs</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <Stethoscope className="w-5 h-5 text-[#00A99D] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Connected Doctors</div>
                  <div className="text-xs text-[#52677D]">Browse specialists by department</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Institutional Listings</div>
                  <div className="text-xs text-[#52677D]">Verified directory &amp; OPD details</div>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => e.preventDefault()}
            className="mt-4 bg-white border border-[#C9E2F5] rounded-2xl p-2 shadow-lg grid grid-cols-1 md:grid-cols-12 gap-2"
          >
            <div className="md:col-span-6 relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hospital by name, specialty or facility (e.g. VIMSAR, IVF)..."
                className="w-full pl-10 pr-3 py-2.5 text-sm text-[#102A43] rounded-xl focus:outline-none"
              />
            </div>
            <div className="md:col-span-4 relative flex items-center border-t md:border-t-0 md:border-l border-slate-200">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5" />
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                placeholder="City / District (e.g. Burla, Sambalpur, Bargarh)"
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

      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="hidden lg:block lg:col-span-3 sticky top-4">{FilterPanel}</aside>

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
                    Explore{" "}{filtered.length}{" "}Partner Hospitals &amp; Medical Hubs
                  </h2>
                  <p className="text-xs text-[#52677D] mt-0.5">
                    Select any hospital to view its departments and specialist doctors.
                  </p>
                </div>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2">
                {selectedTypes.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleItem(setSelectedTypes, t)}
                    className="inline-flex items-center gap-1 bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-3 py-1 rounded-full cursor-pointer"
                  >
                    {t} <X className="w-3.5 h-3.5" />
                  </button>
                ))}
                {selectedDistricts.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleItem(setSelectedDistricts, d)}
                    className="inline-flex items-center gap-1 bg-[#EAF8F5] text-[#00A99D] border border-[#BCE8DF] text-xs font-bold px-3 py-1 rounded-full cursor-pointer"
                  >
                    {d} <X className="w-3.5 h-3.5" />
                  </button>
                ))}
                <button type="button" onClick={clearFilters} className="text-xs font-bold text-[#0878D1] hover:underline px-2 cursor-pointer">
                  Clear All
                </button>
              </div>
            )}

            {filtered.length === 0 ? (
              <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-10 text-center shadow-[0_4px_14px_rgba(9,43,76,0.05)]">
                <p className="text-base font-bold text-[#092B4C]">No matching hospitals found</p>
                <p className="text-xs text-[#52677D] mt-1">Try clearing filters or searching another district.</p>
                <button type="button" onClick={clearFilters} className="mt-4 bg-[#0878D1] text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer">
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
                {filtered.map((h) => {
                  const realDocCount = getDoctorsForHospital(h.slug).length;
                  return (
                    <div
                      key={h.slug}
                      className="h-full bg-white border border-[#D6E7F3] rounded-[14px] overflow-hidden shadow-[0_4px_14px_rgba(9,43,76,0.07)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.11)] hover:-translate-y-[2px] transition duration-200 flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-video w-full bg-slate-100 overflow-hidden">
                          <img src={h.image} alt={h.name} className="w-full h-full object-cover" />
                          <span className="absolute top-3 left-3 bg-[#092B4C]/90 text-white text-xs font-bold px-3 py-1 rounded-full">
                            {h.type}
                          </span>
                        </div>
                        <div className="p-5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-lg font-black text-[#092B4C] leading-snug">{h.name}</h3>
                            <CheckCircle2 className="w-4 h-4 text-[#0878D1] shrink-0 mt-1" />
                          </div>
                          <p className="text-[13px] text-[#52677D] mt-1 flex items-start gap-1.5">
                            <MapPin className="w-4 h-4 text-[#00A99D] shrink-0 mt-0.5" />
                            <span>{h.address}</span>
                          </p>
                          {h.description && (
                            <p className="text-[13px] text-[#52677D] mt-2 leading-relaxed line-clamp-2">
                              {h.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-[#102A43]">
                            <span className="inline-flex items-center gap-1 bg-[#EDF6FF] border border-[#CFE4F5] px-2.5 py-1 rounded-lg">
                              <BedDouble className="w-3.5 h-3.5 text-[#0878D1]" /> {h.beds}
                            </span>
                            <span className="inline-flex items-center gap-1 bg-[#EAF8F5] border border-[#BCE8DF] px-2.5 py-1 rounded-lg text-[#087A56]">
                              <LayoutGrid className="w-3.5 h-3.5" /> {h.deptCountLabel}
                            </span>
                            <span className="inline-flex items-center gap-1 bg-[#EEF3FF] border border-[#D4DFFC] px-2.5 py-1 rounded-lg">
                              <Stethoscope className="w-3.5 h-3.5 text-[#0878D1]" />{" "}
                              {realDocCount > 0 ? `${realDocCount} Listed Doctors` : h.doctorCountLabel}
                            </span>
                            {h.highlights?.slice(0, 2).map((tag: string) => (
                              <span
                                key={tag}
                                className="inline-flex items-center gap-1 bg-[#F8FBFE] border border-[#D6E7F3] text-[#52677D] px-2.5 py-1 rounded-lg"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="px-5 pb-5 grid grid-cols-2 gap-2.5">
                        <Link
                          href={`/v3/hospitals/${h.slug}`}
                          className="inline-flex items-center justify-center bg-[#092B4C] hover:bg-[#0878D1] text-white text-xs sm:text-sm font-bold py-2.5 px-3 rounded-[10px] transition"
                        >
                          View Hospital &rarr;
                        </Link>
                        <Link
                          href={`/v3/hospitals/${h.slug}?tab=departments`}
                          className="inline-flex items-center justify-center gap-1 bg-[#EAF4FF] hover:bg-sky-100 text-[#0878D1] border border-[#CFE4F5] text-xs sm:text-sm font-bold py-2.5 px-3 rounded-[10px] transition"
                        >
                          <LayoutGrid className="w-3.5 h-3.5" /> Departments
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Institutional Onboarding Info Card */}
            <div
              style={{ background: "linear-gradient(110deg, #092B4C, #075A91)" }}
              className="rounded-[14px] p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-4"
            >
              <div>
                <span className="inline-flex items-center gap-1 bg-amber-300/20 text-[#f6df8d] text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-2">
                  <Building2 className="w-3.5 h-3.5" /> Hospital Network Expansion
                </span>
                <h3 className="text-lg font-black text-white">Are You a Hospital Administrator?</h3>
                <p className="text-xs sm:text-sm text-slate-200 mt-1 leading-relaxed max-w-xl">
                  Review your hospital&apos;s DEHAPA listing or submit updated institutional departments, doctor rosters, and OPD details.
                </p>
              </div>
              <Link
                href="/portal/setup"
                className="inline-flex items-center justify-center gap-2 bg-[#FFC928] hover:bg-amber-300 text-[#092B4C] font-black text-sm px-5 py-3 rounded-[10px] shrink-0 transition"
              >
                Join DEHAPA as a Hospital &rarr;
              </Link>
            </div>
          </div>
        </div>
      </main>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end lg:hidden">
          <div className="w-full max-w-xs bg-[#F3F8FC] h-full overflow-y-auto p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-black text-[#092B4C]">Filters</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} className="p-1.5 rounded-lg bg-white border border-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}

      <V3MobileBottomNav active="hospitals" />
    </div>
  );
}

export default function V3HospitalsDirectoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FC]" />}>
      <HospitalsDirectoryInner />
    </Suspense>
  );
}
