"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  LayoutGrid,
  Stethoscope,
  Building2,
  SlidersHorizontal,
  X,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from "lucide-react";
import seedDoctors from "@/data/seed_doctors.json";
import { V3_DEPARTMENTS, V3Department } from "@/data/v3Catalog";
import { fetchAllLiveDoctors, mergeHospitalDoctors } from "@/lib/v3FirestoreHospital";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";

function getDeptGroup(slug: string): string {
  if (["general-medicine", "paediatrics", "dermatology", "psychiatry", "pulmonology", "community-medicine"].includes(slug)) {
    return "Primary & Medicine";
  }
  if (["general-surgery", "orthopaedics", "ent", "ophthalmology", "dentistry", "plastic-surgery", "anaesthesiology"].includes(slug)) {
    return "Surgical & Sensory";
  }
  if (["cardiology", "neurology", "neurosurgery", "nephrology", "urology", "gastroenterology", "oncology", "endocrinology", "emergency-critical-care"].includes(slug)) {
    return "Super-Specialties & ICU";
  }
  if (["obstetrics-gynaecology", "ivf-fertility"].includes(slug)) {
    return "Women & Child";
  }
  return "Diagnostics & Support";
}

const GROUP_OPTIONS = [
  "Primary & Medicine",
  "Surgical & Sensory",
  "Super-Specialties & ICU",
  "Women & Child",
  "Diagnostics & Support",
];

function DepartmentsDirectoryInner() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [onlyWithDoctors, setOnlyWithDoctors] = useState(false);
  const [liveDoctors, setLiveDoctors] = useState<any[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({ category: true, availability: true });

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

  const departmentsWithCounts = useMemo(() => {
    return V3_DEPARTMENTS.map((dept: V3Department) => {
      const count = allDoctors.filter((d) => {
        const sub = `${d.subCategory || ""} ${d.department || ""}`.toLowerCase();
        return dept.match.some((m) => sub.includes(m));
      }).length;
      return {
        ...dept,
        count,
        group: getDeptGroup(dept.slug),
      };
    });
  }, [allDoctors]);

  const toggleGroup = (val: string) => {
    setSelectedGroups((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const clearFilters = () => {
    setQuery("");
    setSelectedGroups([]);
    setOnlyWithDoctors(false);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return departmentsWithCounts.filter((dept) => {
      if (q) {
        const hay = `${dept.name} ${dept.tagline} ${dept.services.join(" ")} ${dept.match.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedGroups.length > 0 && !selectedGroups.includes(dept.group)) {
        return false;
      }
      if (onlyWithDoctors && dept.count === 0) {
        return false;
      }
      return true;
    });
  }, [departmentsWithCounts, query, selectedGroups, onlyWithDoctors]);

  const hasActiveFilters = Boolean(query.trim() || selectedGroups.length > 0 || onlyWithDoctors);

  const FilterPanel = (
    <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-4 shadow-[0_4px_14px_rgba(9,43,76,0.06)] space-y-4">
      <div className="flex items-center justify-between border-b border-[#EDF3F8] pb-3">
        <span className="font-black text-[#092B4C] text-base">Filter Specialties</span>
        {hasActiveFilters && (
          <button type="button" onClick={clearFilters} className="text-xs font-bold text-[#0878D1] hover:underline cursor-pointer">
            Clear All
          </button>
        )}
      </div>

      <div>
        <button
          type="button"
          onClick={() => setOpenGroups((p) => ({ ...p, category: !p.category }))}
          className="w-full flex items-center justify-between text-xs font-black text-[#092B4C] uppercase tracking-wider py-1 cursor-pointer"
        >
          <span>Department Category</span>
          {openGroups.category ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openGroups.category && (
          <div className="mt-2.5 space-y-2.5">
            {GROUP_OPTIONS.map((grp) => (
              <label key={grp} className="flex items-center gap-2.5 text-[13.5px] text-[#102A43] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedGroups.includes(grp)}
                  onChange={() => toggleGroup(grp)}
                  className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
                />
                <span>{grp}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-[#EDF3F8] pt-3">
        <button
          type="button"
          onClick={() => setOpenGroups((p) => ({ ...p, availability: !p.availability }))}
          className="w-full flex items-center justify-between text-xs font-black text-[#092B4C] uppercase tracking-wider py-1 cursor-pointer"
        >
          <span>Directory Status</span>
          {openGroups.availability ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openGroups.availability && (
          <div className="mt-2.5">
            <label className="flex items-center gap-2.5 text-[13.5px] text-[#102A43] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyWithDoctors}
                onChange={(e) => setOnlyWithDoctors(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
              />
              <span>With Listed Doctors Only</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav active="departments" breadcrumbs={[{ label: "Departments" }]} />

      {/* Sky-Blue Directory Hero */}
      <section className="bg-gradient-to-br from-[#e0f2fe] via-[#bae6fd]/50 to-[#f0f9ff] border-b border-sky-200/70">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <h1 className="text-3xl md:text-5xl font-black text-[#092B4C] leading-tight">
                <span className="text-[#0878D1]">Medical</span> Departments
              </h1>
              <p className="text-sm md:text-[15px] text-[#52677D] mt-2.5 leading-relaxed">
                Explore {V3_DEPARTMENTS.length}+ clinical, surgical, and super-specialty departments to find trusted specialists across hospitals and private clinics.
              </p>
            </div>

            <div className="lg:col-span-4 flex justify-center">
              <img
                src="/v3/departments-directory-hero.jpg"
                alt="Medical Departments Directory"
                className="w-full max-w-sm h-44 object-cover rounded-2xl mix-blend-multiply"
              />
            </div>

            <div className="lg:col-span-3 space-y-2 hidden sm:block">
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <LayoutGrid className="w-5 h-5 text-[#0878D1] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">{V3_DEPARTMENTS.length}+ Specialties</div>
                  <div className="text-xs text-[#52677D]">Clinical &amp; super-specialty care</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <Stethoscope className="w-5 h-5 text-[#00A99D] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">{allDoctors.length}+ Listed Doctors</div>
                  <div className="text-xs text-[#52677D]">Hospital &amp; private specialists</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Connected Hospitals</div>
                  <div className="text-xs text-[#52677D]">Medical college &amp; NABH hubs</div>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => e.preventDefault()}
            className="mt-6 bg-white rounded-2xl border border-[#D6E7F3] shadow-[0_6px_20px_rgba(9,43,76,0.08)] p-2 grid grid-cols-1 md:grid-cols-12 gap-2"
          >
            <div className="md:col-span-10 relative flex items-center">
              <Search className="w-4 h-4 text-[#0878D1] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search specialty, condition, or treatment (e.g. Cardiology, Diabetes, Knee Pain, IVF)..."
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
                    Explore{" "}{filtered.length}{" "}Medical Departments
                  </h2>
                  <p className="text-xs text-[#52677D] mt-0.5">
                    Select any department to view all specialists, treatments, and partner hospitals.
                  </p>
                </div>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2">
                {selectedGroups.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGroup(g)}
                    className="inline-flex items-center gap-1 bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-3 py-1 rounded-full cursor-pointer"
                  >
                    {g} <X className="w-3.5 h-3.5" />
                  </button>
                ))}
                {onlyWithDoctors && (
                  <button
                    type="button"
                    onClick={() => setOnlyWithDoctors(false)}
                    className="inline-flex items-center gap-1 bg-[#EAF8F5] text-[#00A99D] border border-[#BCE8DF] text-xs font-bold px-3 py-1 rounded-full cursor-pointer"
                  >
                    With Listed Doctors <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button type="button" onClick={clearFilters} className="text-xs font-bold text-[#0878D1] hover:underline px-2 cursor-pointer">
                  Clear All
                </button>
              </div>
            )}

            {filtered.length === 0 ? (
              <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-10 text-center shadow-[0_4px_14px_rgba(9,43,76,0.05)]">
                <p className="text-base font-bold text-[#092B4C]">No matching departments found</p>
                <p className="text-xs text-[#52677D] mt-1">Try clearing filters or searching another specialty keyword.</p>
                <button type="button" onClick={clearFilters} className="mt-4 bg-[#0878D1] text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer">
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-[18px]">
                {filtered.map((dept) => (
                  <Link
                    key={dept.slug}
                    href={`/v3/departments/${dept.slug}`}
                    className="h-full bg-white border border-[#D6E7F3] hover:border-[#0878D1] rounded-[14px] overflow-hidden shadow-[0_4px_14px_rgba(9,43,76,0.07)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.11)] hover:-translate-y-[3px] transition duration-200 flex flex-col justify-between group"
                  >
                    <div>
                      <div className="relative aspect-video w-full bg-slate-100 overflow-hidden">
                        <img
                          src={dept.image}
                          alt={dept.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-2.5 left-2.5 bg-[#092B4C]/85 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                          {dept.group}
                        </span>
                      </div>
                      <div className="p-4">
                        <h3 className="text-[16px] font-black text-[#092B4C] group-hover:text-[#0878D1] transition-colors leading-snug">
                          {dept.name}
                        </h3>
                        <p className="text-[13px] text-[#52677D] mt-1 leading-relaxed line-clamp-2">
                          {dept.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-3 py-1 rounded-full">
                        <Stethoscope className="w-3.5 h-3.5" /> {dept.count} Doctors
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#092B4C] group-hover:text-[#0878D1]">
                        Explore <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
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

      <V3MobileBottomNav active="departments" />
    </div>
  );
}

export default function V3DepartmentsDirectoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FC]" />}>
      <DepartmentsDirectoryInner />
    </Suspense>
  );
}
