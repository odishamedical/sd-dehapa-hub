"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  FlaskConical,
  SlidersHorizontal,
  X,
  CheckCircle2,
  MessageSquare,
  Clock,
  Building2,
  AlertCircle,
} from "lucide-react";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { PHASE1_BANNER_TEXT } from "@/lib/phaseFlags";

interface DiagnosticItem {
  id: string;
  name: string;
  category: "Radiology & Imaging" | "Pathology & Blood" | "Hospital Diagnostic Unit";
  city: string;
  address: string;
  image: string;
  tests: string[];
  timings: string;
  hospitalSlug?: string;
}

const PARTNER_DIAGNOSTIC_UNITS: DiagnosticItem[] = [
  {
    id: "vimsar-central-diagnostics",
    name: "VIMSAR Central Diagnostic & Radiology Unit",
    category: "Hospital Diagnostic Unit",
    city: "Burla, Sambalpur",
    address: "VIMSAR Campus, Burla, Sambalpur, Odisha – 768017",
    image: "/vimsar/depts/dept_radiodiagnosis.jpg",
    tests: ["CT Scan", "MRI", "Digital X-Ray", "Ultrasound", "Central Pathology", "Biochemistry"],
    timings: "24×7 Emergency Lab & OPD Hours",
    hospitalSlug: "vimsar",
  },
  {
    id: "kishori-mri-ct-diagnostics",
    name: "Kishori Global Advanced MRI, CT & Lab Center",
    category: "Radiology & Imaging",
    city: "Bargarh",
    address: "Kishori Global Hospital, Bargarh, Odisha – 768028",
    image: "/kishori/05_mri_ct_diagnostics_1100.jpg",
    tests: ["MRI Scan", "CT Scan", "2D Echo", "ECG", "Complete Blood Count", "HbA1c & Lipid Profile"],
    timings: "24×7 Diagnostic & Emergency Support",
    hospitalSlug: "kishori-global",
  },
  {
    id: "vimsar-pathology-biochem",
    name: "VIMSAR Pathology, Microbiology & Biochemistry Labs",
    category: "Pathology & Blood",
    city: "Burla, Sambalpur",
    address: "VIMSAR Academic & Hospital Block, Burla, Odisha",
    image: "/vimsar/depts/dept_pathology.jpg",
    tests: ["Histopathology", "Culture & Sensitivity", "Liver & Kidney Function", "Thyroid Profile", "HbA1c"],
    timings: "Mon–Sat • Morning OPD Collection",
    hospitalSlug: "vimsar",
  },
];

const CATEGORIES = ["Radiology & Imaging", "Pathology & Blood", "Hospital Diagnostic Unit"];

function DiagnosticsDirectoryInner() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [liveLabs, setLiveLabs] = useState<DiagnosticItem[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const fetchLabs = async () => {
      try {
        const { collection, getDocs, query: fsQuery } = await import("firebase/firestore");
        const { db } = await import("@/lib/firebase");
        const snap = await getDocs(fsQuery(collection(db, "directory")));
        const items: DiagnosticItem[] = [];
        snap.docs.forEach((d) => {
          const data: any = d.data();
          const cat = (data.category || "").toLowerCase();
          const role = (data.role || "").toLowerCase();
          const isLab = ["lab", "diagnostic", "diagnostics", "pathology", "radiology"].includes(cat) || role === "lab";
          const isLive = data.isPublic !== false && data.isPublished !== false && data.adminLocked !== true;
          if (!isLab || !isLive) return;

          items.push({
            id: d.id,
            name: data.name || "Diagnostic Center",
            category: "Pathology & Blood",
            city: data.city || "Odisha",
            address: data.address || `${data.city || "Odisha"}, India`,
            image: data.image || "/vimsar/depts/dept_biochemistry.jpg",
            tests: Array.isArray(data.services) && data.services.length > 0 ? data.services.slice(0, 6) : ["Blood Tests", "Urine & Biochemistry", "Health Checkup"],
            timings: data.opdTimings || "Morning & Evening Hours",
          });
        });
        if (items.length > 0) setLiveLabs(items);
      } catch {
        // fallback cleanly
      }
    };
    fetchLabs();
  }, []);

  const allUnits = useMemo(() => [...PARTNER_DIAGNOSTIC_UNITS, ...liveLabs], [liveLabs]);

  const toggleCat = (val: string) => {
    setSelectedCats((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allUnits.filter((u) => {
      if (q) {
        const hay = `${u.name} ${u.city} ${u.address} ${u.tests.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedCats.length > 0 && !selectedCats.includes(u.category)) return false;
      return true;
    });
  }, [allUnits, query, selectedCats]);

  const FilterPanel = (
    <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-4 shadow-[0_4px_14px_rgba(9,43,76,0.06)] space-y-4">
      <div className="flex items-center justify-between border-b border-[#EDF3F8] pb-3">
        <span className="font-black text-[#092B4C] text-base">Filter Diagnostics</span>
        {selectedCats.length > 0 && (
          <button type="button" onClick={() => setSelectedCats([])} className="text-xs font-bold text-[#0878D1] hover:underline cursor-pointer">
            Clear All
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="text-xs font-black text-[#092B4C] uppercase tracking-wider">Category</div>
        {CATEGORIES.map((cat) => (
          <label key={cat} className="flex items-center gap-2.5 text-[13.5px] text-[#102A43] cursor-pointer">
            <input
              type="checkbox"
              checked={selectedCats.includes(cat)}
              onChange={() => toggleCat(cat)}
              className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
            />
            <span>{cat}</span>
          </label>
        ))}
      </div>

      <div className="bg-[#F1EEFF] border border-[#DDD5FF] rounded-xl p-3.5 text-xs">
        <div className="font-black text-[#092B4C]">Home Sample Collection</div>
        <span className="inline-block mt-1 bg-white text-indigo-700 border border-[#DDD5FF] text-[10px] font-black px-2 py-0.5 rounded-full">
          Coming in Phase 2
        </span>
        <p className="text-[#52677D] mt-1.5 leading-relaxed">
          Online test booking and doorstep phlebotomy scheduling will launch in Phase 2.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav active="diagnostics" breadcrumbs={[{ label: "Diagnostics" }]} />

      <section className="bg-gradient-to-br from-[#e0f2fe] via-[#bae6fd]/50 to-[#f0f9ff] border-b border-sky-200/70">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <h1 className="text-3xl md:text-5xl font-black text-[#092B4C] leading-tight">
                <span className="text-[#0878D1]">Diagnostics</span> &amp; Labs
              </h1>
              <p className="text-sm md:text-[15px] text-[#52677D] mt-2.5 leading-relaxed">
                Find MRI, CT Scan, Pathology, Blood Tests, ECG, and Hospital Diagnostic Units across Western Odisha.
              </p>
            </div>

            <div className="lg:col-span-4 flex justify-center">
              <img
                src="/v3/card-diagnostics.jpg"
                alt="Diagnostics & Laboratory Services"
                className="w-full max-w-sm h-44 object-cover rounded-2xl mix-blend-multiply"
              />
            </div>

            <div className="lg:col-span-3 space-y-2 hidden sm:block">
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <FlaskConical className="w-5 h-5 text-[#0878D1] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Imaging &amp; Pathology</div>
                  <div className="text-xs text-[#52677D]">MRI, CT, X-Ray, Blood &amp; HbA1c</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-[#00A99D] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Hospital Units</div>
                  <div className="text-xs text-[#52677D]">VIMSAR &amp; NABH Partner Labs</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Home Collection</div>
                  <div className="text-xs text-[#52677D]">Planned for Phase 2</div>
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
                placeholder="Search test, scan, or lab (e.g. MRI, CT Scan, HbA1c, Thyroid, Burla, Bargarh)..."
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

          <div className="lg:col-span-9 space-y-5 min-w-0">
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
                    Explore{" "}{filtered.length}{" "}Diagnostic &amp; Lab Centers
                  </h2>
                  <p className="text-xs text-[#52677D] mt-0.5">
                    Hospital diagnostic wings and registered laboratory partners.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
              {filtered.map((unit) => (
                <div
                  key={unit.id}
                  className="h-full bg-white border border-[#D6E7F3] rounded-[14px] overflow-hidden shadow-[0_4px_14px_rgba(9,43,76,0.07)] flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-video w-full bg-slate-100 overflow-hidden">
                      <img src={unit.image} alt={unit.name} className="w-full h-full object-cover" />
                      <span className="absolute top-3 left-3 bg-[#092B4C]/90 text-white text-xs font-bold px-3 py-1 rounded-full">
                        {unit.category}
                      </span>
                    </div>
                    <div className="p-5 space-y-2.5">
                      <h3 className="text-lg font-black text-[#092B4C] leading-snug">{unit.name}</h3>
                      <p className="text-[13px] text-[#52677D] flex items-start gap-1.5">
                        <MapPin className="w-4 h-4 text-[#00A99D] shrink-0 mt-0.5" />
                        <span>{unit.address}</span>
                      </p>
                      <div className="inline-flex items-center gap-1.5 bg-[#EAF8F2] border border-[#B8E8D0] text-[#087A56] text-xs font-bold px-2.5 py-1 rounded-md">
                        <Clock className="w-3.5 h-3.5 shrink-0" /> {unit.timings}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {unit.tests.map((t) => (
                          <span
                            key={t}
                            className="inline-flex items-center gap-1 bg-[#EDF6FF] border border-[#CFE4F5] text-[#092B4C] text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                          >
                            <CheckCircle2 className="w-3 h-3 text-[#0878D1]" /> {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 flex gap-2.5">
                    <Link
                      href={`/v3/diagnostics/${unit.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#092B4C] hover:bg-slate-900 text-white text-xs sm:text-sm font-bold py-2.5 px-3 rounded-[10px] transition"
                    >
                      View Center &rarr;
                    </Link>
                    <Link
                      href={`/contact?diagnostic=${encodeURIComponent(unit.name)}`}
                      className="inline-flex items-center justify-center gap-1.5 bg-[#0878D1] hover:bg-sky-700 text-white text-xs sm:text-sm font-bold py-2.5 px-3.5 rounded-[10px] transition"
                    >
                      <MessageSquare className="w-4 h-4" /> Inquiry
                    </Link>
                    {unit.hospitalSlug && (
                      <Link
                        href={`/v3/hospitals/${unit.hospitalSlug}`}
                        className="inline-flex items-center justify-center bg-[#EAF4FF] hover:bg-sky-100 text-[#0878D1] border border-[#CFE4F5] text-xs sm:text-sm font-bold py-2.5 px-3 rounded-[10px] transition"
                      >
                        Hospital &rarr;
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-[#FFF8E8] border border-[#F4DEAC] rounded-[14px] p-4 text-xs text-amber-950 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-black">Phase 1 Directory Notice: </span>
                {PHASE1_BANNER_TEXT}
              </div>
            </div>

            <div
              style={{ background: "linear-gradient(110deg, #092B4C, #075A91)" }}
              className="rounded-[14px] p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <span className="inline-flex items-center gap-1 bg-amber-300/20 text-[#f6df8d] text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-2">
                  <FlaskConical className="w-3.5 h-3.5" /> For Diagnostic &amp; Pathology Labs
                </span>
                <h3 className="text-lg font-black text-white">List Your Diagnostic Center on DEHAPA</h3>
                <p className="text-xs sm:text-sm text-slate-200 mt-1 leading-relaxed max-w-xl">
                  Publish your test menu, MRI/CT/Pathology facilities, and prepare for Phase 2 home sample collection.
                </p>
              </div>
              <Link
                href="/portal/lab"
                className="inline-flex items-center justify-center gap-2 bg-[#FFC928] hover:bg-amber-300 text-[#092B4C] font-black text-sm px-5 py-3 rounded-[10px] shrink-0 transition"
              >
                Register Diagnostic Lab &rarr;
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

      <V3MobileBottomNav active="home" />
    </div>
  );
}

export default function V3DiagnosticsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FC]" />}>
      <DiagnosticsDirectoryInner />
    </Suspense>
  );
}
