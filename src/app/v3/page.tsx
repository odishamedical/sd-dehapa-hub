"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { getRealPhotoUrl, getInitials } from "@/lib/avatar";
import { HIDDEN_BOOK_SLUGS, V3_TIER1_BOOKS } from "@/data/v3Books";
import {
  Search,
  MapPin,
  Ambulance,
  Stethoscope,
  Building2,
  Video,
  CalendarCheck,
  BookOpen,
  ArrowRight,
  Sparkles,
  FlaskConical,
  LayoutDashboard,
  Home,
  User,
  LayoutGrid,
  CheckCircle2,
  BedDouble,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import seedDoctors from "@/data/seed_doctors.json";

const ALL_PHOTO_DOCTORS = (seedDoctors as any[]).filter(
  (d) => d.image && d.image !== "/images/doctor.png"
);

const DEFAULT_FEATURED_DOCTORS = ALL_PHOTO_DOCTORS.slice(0, 12);

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const BASE_DEPARTMENTS = [
  { name: "General Medicine", image: "/vimsar/depts/dept_general_medicine.jpg", match: ["general medicine", "medicine"] },
  { name: "General Surgery", image: "/vimsar/depts/dept_general_surgery.jpg", match: ["general surgery", "surgery"] },
  { name: "Cardiology", image: "/vimsar/depts/dept_cardiology.jpg", match: ["cardiology"] },
  { name: "Orthopaedics", image: "/vimsar/depts/dept_orthopaedics.jpg", match: ["orthopaedics", "orthopedics"] },
  { name: "Paediatrics", image: "/vimsar/depts/dept_paediatrics.jpg", match: ["paediatrics", "pediatrics"] },
  { name: "Neurology", image: "/vimsar/depts/dept_neurology.jpg", match: ["neurology"] },
  { name: "Obstetrics & Gynaecology", image: "/vimsar/depts/dept_obs_gynae.jpg", match: ["obstetrics", "gynaecology", "gynecology"] },
  { name: "Ophthalmology", image: "/vimsar/depts/dept_ophthalmology.jpg", match: ["ophthalmology"] },
];

const ISBN_BOOKS = [
  {
    slug: "pregnancy-and-motherhood",
    tag: "Maternity & Obstetrics",
    title: "Pregnancy and Motherhood",
    author: "Dr. Pyarilal Tripathy",
    isbn: "978-81-186300-3-6",
    mrp: "₹700/-",
    front: "/kishori/Pregnancy_and_Motherhood_Front_Cover_300DPI_420.jpg",
    back: "/kishori/Pregnancy_and_Motherhood_Back_Cover_300DPI_420.jpg",
    href: "/guides/pregnancy-and-motherhood",
  },
  {
    slug: "the-complete-fertility-guide",
    tag: "Fertility & IVF",
    title: "The Complete Fertility Guide",
    author: "Dr. Pyarilal Tripathy",
    isbn: "978-81-186300-2-9",
    mrp: "₹700/-",
    front: "/kishori/The_Complete_Fertility_Guide_Front_Cover_300DPI_420.jpg",
    back: "/kishori/The_Complete_Fertility_Guide_Back_Cover_300DPI_420.jpg",
    href: "/guides/the-complete-fertility-guide",
  },
  {
    slug: "the-complete-life-gita",
    tag: "Wisdom & Healing",
    title: "The Complete Life Gita",
    author: "Shyam Sundar Dash",
    isbn: "978-81-186300-1-2",
    mrp: "₹700/-",
    front: "/v3/books/life_gita_front.jpg",
    back: "/v3/books/life_gita_back.jpg",
    href: "/guides",
  },
  {
    slug: "beyond-the-leaf",
    tag: "Botanical & Wellness",
    title: "Beyond the Leaf",
    author: "Shyam Dash Creation",
    isbn: "978-81-186300-0-5",
    mrp: "₹700/-",
    front: "/v3/books/beyond_leaf_front.jpg",
    back: "/v3/books/beyond_leaf_back.jpg",
    href: "/guides",
  },
  {
    slug: "the-diabetes-lifestyle-blueprint",
    tag: "Diabetes & Metabolic",
    title: "The Diabetes Lifestyle Blueprint",
    author: "DehaPa Medical Series",
    isbn: "978-81-182270-7-6",
    mrp: "₹700/-",
    front: "/v3/books/diabetes_blueprint_front.jpg",
    back: "/v3/books/diabetes_blueprint_back.jpg",
    href: "/guides",
  },
  {
    slug: "defeating-diabetes",
    tag: "Clinical Patient Guide",
    title: "Defeating Diabetes",
    author: "DehaPa Medical Series",
    isbn: "978-81-182270-8-3",
    mrp: "₹700/-",
    front: "/v3/books/defeating_diabetes_front.jpg",
    back: "/v3/books/defeating_diabetes_back.jpg",
    href: "/guides",
  },
];

const QUICK_NAV = [
  { label: "Home", href: "/" },
  { label: "Doctors", href: "/v3/doctors" },
  { label: "Hospitals", href: "/v3/hospitals" },
  { label: "Departments", href: "/v3/departments" },
  { label: "Diagnostics", href: "/v3/diagnostics" },
  { label: "Online Consultation", href: "/v3/online-consultation" },
  { label: "Emergency", href: "/v3/emergency", isEmergency: true },
  { label: "Health Library", href: "/v3/guides" },
  { label: "Dashboard", href: "/portal" },
];

const SEARCH_TABS = [
  { key: "doctors", label: "Doctors", icon: Stethoscope, placeholder: "Search doctor by name, specialty or condition..." },
  { key: "hospitals", label: "Hospitals", icon: Building2, placeholder: "Search hospital (VIMSAR, Kishori Global...)" },
  { key: "departments", label: "Departments", icon: LayoutGrid, placeholder: "Search department (Cardiology, Medicine, Ortho...)" },
  { key: "labs", label: "Diagnostics", icon: FlaskConical, placeholder: "Search MRI, CT Scan, Blood Test, Pathology..." },
] as const;

function SectionViewAllButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-white border border-[#D5E6F5] text-[#0878D1] text-sm font-semibold whitespace-nowrap shadow-[0_2px_6px_rgba(9,43,76,0.04)] hover:bg-[#eef7ff] hover:border-[#0878D1] transition"
    >
      {label} &rarr;
    </Link>
  );
}

export default function V3HomepagePreview() {
  const router = useRouter();
  const [searchTab, setSearchTab] = useState<"doctors" | "hospitals" | "departments" | "labs">("doctors");
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [featuredDoctors, setFeaturedDoctors] = useState<any[]>(DEFAULT_FEATURED_DOCTORS);
  const [books, setBooks] = useState(ISBN_BOOKS);
  const [publicCfg, setPublicCfg] = useState<any>(null);
  const [doctorsPaused, setDoctorsPaused] = useState(false);
  const [booksPaused, setBooksPaused] = useState(false);
  const [doctorsTick, setDoctorsTick] = useState(0);
  const [booksTick, setBooksTick] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);
  const booksCarouselRef = useRef<HTMLDivElement>(null);

  const scrollCarousel = (
    ref: React.RefObject<HTMLDivElement | null>,
    dir: "left" | "right",
    isAuto = false
  ) => {
    const el = ref.current;
    if (!el) return;
    if (dir === "right") {
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 12;
      if (atEnd) {
        el.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
    }
    const amount = el.clientWidth * 0.85;
    el.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
    if (!isAuto) {
      if (ref === carouselRef) setDoctorsTick((t) => t + 1);
      if (ref === booksCarouselRef) setBooksTick((t) => t + 1);
    }
  };

  useEffect(() => {
    // Load published V3 public configuration from staging (sections, nav, ads, emergency, hidden books)
    fetch("/api/v3/public/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!cfg) return;
        setPublicCfg(cfg);
        if (cfg.website?.seo?.title) {
          document.title = cfg.website.seo.title;
        }
        const hidden: string[] = Array.isArray(cfg.hiddenBookSlugs) ? cfg.hiddenBookSlugs : [];
        setBooks(shuffleArray(ISBN_BOOKS.filter((b) => !hidden.includes(b.slug))));
      })
      .catch(() => {
        setBooks(shuffleArray(ISBN_BOOKS));
      });

    const loadFeatured = async () => {
      try {
        const snap = await getDoc(doc(db, "page_layouts", "v3_home"));
        if (snap.exists()) {
          const data = snap.data();
          const ids: string[] = Array.isArray(data?.featuredDoctorIds) ? data.featuredDoctorIds : [];
          const mode: string = data?.featuredMode || "pinned_plus_random";
          const shouldShuffle: boolean = data?.shuffleOrder !== false;

          if (ids.length > 0) {
            const byId = new Map((seedDoctors as any[]).map((d) => [d.id, d]));
            const pickedRaw = ids.map((id) => byId.get(id)).filter(Boolean);
            const picked = shouldShuffle ? shuffleArray(pickedRaw) : pickedRaw;

            if (mode === "featured_only") {
              setFeaturedDoctors(picked);
              return;
            }

            const extrasPool = ALL_PHOTO_DOCTORS.filter((d) => !ids.includes(d.id));
            const extras = shouldShuffle ? shuffleArray(extrasPool) : extrasPool;
            const combined = [...picked, ...extras].slice(0, Math.max(12, picked.length));
            if (combined.length > 0) {
              setFeaturedDoctors(combined);
              return;
            }
          }
        }
      } catch {
        // fallback to shuffled pool below
      }
      setFeaturedDoctors(shuffleArray(ALL_PHOTO_DOCTORS).slice(0, 12));
    };
    loadFeatured();
  }, []);

  useEffect(() => {
    if (doctorsPaused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      scrollCarousel(carouselRef, "right", true);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [doctorsPaused, doctorsTick, featuredDoctors.length]);

  useEffect(() => {
    if (booksPaused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      scrollCarousel(booksCarouselRef, "right", true);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [booksPaused, booksTick, books.length]);

  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    BASE_DEPARTMENTS.forEach((dept) => {
      counts[dept.name] = (seedDoctors as any[]).filter((d) => {
        const sub = (d.subCategory || d.department || "").toLowerCase();
        return dept.match.some((m) => sub.includes(m));
      }).length;
    });
    return counts;
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city.trim()) params.set("city", city.trim());
    const targetRoute = searchTab === "departments" ? "/search/doctors" : `/search/${searchTab}`;
    router.push(`${targetRoute}${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const activePlaceholder = SEARCH_TABS.find((t) => t.key === searchTab)?.placeholder || "";

  const effectiveNav = publicCfg?.website?.navMenus
    ? [
        { label: "Home", href: "/" },
        ...publicCfg.website.navMenus.map((m: any) => ({
          label: m.label,
          href: m.href,
          isEmergency: m.href === "/v3/emergency",
        })),
      ]
    : QUICK_NAV;

  const visibleSectionKeys = new Set<string>(
    (publicCfg?.website?.sections || []).map((s: any) => s.key)
  );
  const hasPublishedSections = Boolean(publicCfg?.website?.sections);
  const isSectionVisible = (key: string) =>
    !hasPublishedSections || visibleSectionKeys.has(key);
  const homeEmergencies = (publicCfg?.activeEmergencies || []).filter(
    (e: any) => e.showOnHomepage
  );
  const homeAds = (publicCfg?.activeAds || []).filter(
    (a: any) => a.placementSlot === "home_top" || a.placementSlot === "home_mid"
  );

  return (
    <div className="min-h-screen bg-[#f5fafd] text-slate-900 font-sans pb-16 md:pb-0">
      {/* 1. Section Navigation Strip */}
      <nav className="bg-white border-b border-slate-200 shadow-xs mt-20 md:mt-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {effectiveNav.map((item: any) => (
            <Link
              key={item.label}
              href={item.href}
              className={`px-4 py-2 rounded-full text-sm sm:text-[14.5px] font-bold whitespace-nowrap transition ${
                item.isEmergency
                  ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                  : "text-slate-700 hover:bg-slate-100 hover:text-[#092B4C]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* 2. Mockup-Style Seamless Sky-Blue Hero + Overlapping 4-Tab Search */}
      <section className="bg-gradient-to-br from-[#e0f2fe] via-[#bae6fd]/60 to-[#f0f9ff] border-b border-sky-200/70">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left Headline */}
            <div className="lg:col-span-5">
              <h1 className="text-3xl md:text-5xl font-black text-[#092B4C] leading-[1.12] tracking-tight">
                Connect with Trusted{" "}
                <span className="text-[#0878D1]">Doctors, Hospitals</span>{" "}
                &amp; Diagnostic Centers
              </h1>
              <p className="text-slate-700 mt-4 text-sm md:text-base font-medium leading-relaxed">
                In-person OPD visits, online video consultation, diagnostic tests, and 24&times;7 emergency care &mdash; all in one platform.
              </p>
            </div>

            {/* Center Seamless Doctor Duo (No Box Border) */}
            <div className="lg:col-span-4 flex justify-center self-end">
              <img
                src="/v3/hero-doctors.jpg"
                alt="Trusted Indian Healthcare Doctors"
                className="w-full max-w-md h-56 md:h-64 object-cover object-top rounded-t-3xl mix-blend-multiply"
              />
            </div>

            {/* Right 3 Stacked Action Cards */}
            <div className="lg:col-span-3 space-y-2.5">
              <Link
                href="#consultations"
                className="bg-white/95 rounded-2xl p-3.5 shadow-sm border border-white hover:border-[#00A99D] hover:shadow-md transition flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#00A99D] flex items-center justify-center shrink-0">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-[#092B4C] text-sm">Online Consultation</div>
                  <div className="text-[11px] text-slate-500">Consult doctor from home</div>
                </div>
              </Link>

              <Link
                href="/contact"
                className="bg-white/95 rounded-2xl p-3.5 shadow-sm border border-white hover:border-[#0878D1] hover:shadow-md transition flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0878D1] flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-[#092B4C] text-sm">In-Person OPD Visit</div>
                  <div className="text-[11px] text-slate-500">Book appointment at hospital</div>
                </div>
              </Link>

              <Link
                href="/v3/diagnostics"
                className="bg-white/95 rounded-2xl p-3.5 shadow-sm border border-white hover:border-indigo-400 hover:shadow-md transition flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-[#092B4C] text-sm">Diagnostic Tests</div>
                  <div className="text-[11px] text-slate-500">Find labs &amp; book tests online</div>
                </div>
              </Link>
            </div>
          </div>

          {/* 4-Tab Unified Search Bar (Tucked Right Against Doctor Duo) */}
          <div className="-mt-3 relative z-20">
            <div className="inline-flex flex-wrap bg-white/95 border border-b-0 border-slate-200 rounded-t-2xl p-1 gap-1 shadow-xs">
              {SEARCH_TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setSearchTab(t.key)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      searchTab === t.key
                        ? "bg-[#0878D1] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#092B4C] hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {t.label}
                  </button>
                );
              })}
            </div>
            <form
              onSubmit={handleSearch}
              className="bg-white border border-slate-200 rounded-b-2xl rounded-tr-2xl p-2 shadow-xl grid grid-cols-1 md:grid-cols-12 gap-2"
            >
              <div className="md:col-span-6 relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={activePlaceholder}
                  className="w-full pl-10 pr-3 py-3 text-sm text-slate-900 rounded-xl focus:outline-none"
                />
              </div>
              <div className="md:col-span-4 relative flex items-center border-t md:border-t-0 md:border-l border-slate-200">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City / District (e.g. Sambalpur, Bargarh)"
                  className="w-full pl-10 pr-3 py-3 text-sm text-slate-900 rounded-xl focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="md:col-span-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-sm py-3 px-5 rounded-xl transition cursor-pointer shadow-sm"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 3. Dynamic Published Staging Blocks (Emergency Strip & Ad/Sponsor Slots) */}
      {(isSectionVisible("emergency_strip") && homeEmergencies.length > 0) ||
      (isSectionVisible("ad_slot_top") && homeAds.length > 0) ? (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-5 space-y-3">
          {isSectionVisible("emergency_strip") && homeEmergencies.length > 0 && (
            <div
              data-testid="homepage-emergency-strip"
              className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-black uppercase">
                  24x7 Emergency Network
                </span>
                {homeEmergencies.map((em: any) => (
                  <a
                    key={em.id}
                    href={`tel:${em.phone}`}
                    className="text-xs font-bold text-[#092B4C] bg-white border border-rose-200 px-3 py-1.5 rounded-xl hover:border-rose-400"
                  >
                    {em.name} ({em.district}): <span className="text-rose-600">{em.phone}</span>{" "}
                    {em.contactVerifiedDate && (
                      <span className="text-[10px] text-[#00A99D] ml-1">
                        • Verified {em.contactVerifiedDate}
                      </span>
                    )}
                  </a>
                ))}
              </div>
              <Link href="/v3/emergency" className="text-xs font-extrabold text-rose-700 hover:underline">
                All Emergency Contacts &rarr;
              </Link>
            </div>
          )}

          {isSectionVisible("ad_slot_top") && homeAds.length > 0 && (
            <div
              data-testid="homepage-ad-slots"
              className="grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              {homeAds.map((ad: any) => (
                <div
                  key={ad.id}
                  className="bg-white border border-[#D6E7F3] rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-xs"
                >
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                      Sponsored • {ad.sponsorName}
                    </span>
                    <div className="text-sm font-black text-[#092B4C] mt-1">{ad.title}</div>
                  </div>
                  <span className="text-[11px] font-bold text-[#0878D1]">
                    {ad.campaignType === "adsense_slot" ? "AdSense Slot" : "Featured"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* 3. Crisp 6-Pill Floating Icon Trust & Emergency Bar */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-5 pb-2">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {[
            { label: "Doctors", value: "227+ Verified", href: "/v3/doctors", icon: Stethoscope, iconColor: "text-[#0878D1]", emergency: false },
            { label: "Hospitals", value: "5+ Partner Hubs", href: "/v3/hospitals", icon: Building2, iconColor: "text-[#0878D1]", emergency: false },
            { label: "Departments", value: "27+ Specialties", href: "/v3/departments", icon: LayoutGrid, iconColor: "text-[#0878D1]", emergency: false },
            { label: "Diagnostics", value: "Book Tests & Scans", href: "/v3/diagnostics", icon: FlaskConical, iconColor: "text-indigo-600", emergency: false },
            { label: "Telehealth", value: "Video Consultation", href: "/v3/online-consultation", icon: Video, iconColor: "text-purple-600", emergency: false },
            { label: "Emergency", value: "24×7 Ambulance", href: "/v3/emergency", icon: Ambulance, iconColor: "text-[#DC3545]", emergency: true },
          ].map((pill) => {
            const Icon = pill.icon;
            return (
              <Link
                key={pill.label}
                href={pill.href}
                className={`rounded-2xl px-4 py-3.5 shadow-sm hover:shadow-md transition flex items-center gap-3.5 border ${
                  pill.emergency
                    ? "bg-rose-50 border-rose-200 hover:border-rose-400"
                    : "bg-white border-slate-200 hover:border-[#0878D1]"
                }`}
              >
                <Icon className={`w-7 h-7 shrink-0 ${pill.iconColor}`} />
                <div className="min-w-0">
                  <div className={`text-sm font-black ${pill.emergency ? "text-[#DC3545]" : "text-[#092B4C]"}`}>
                    {pill.label}
                  </div>
                  <div className="text-xs font-medium text-slate-600 truncate">{pill.value}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Meet Our Healthcare Professionals (1-Row Carousel with < > Arrows + Passport Cards) */}
      <section id="featured-doctors" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-2xl md:text-3xl font-black text-[#092B4C] flex items-center gap-2">
              <Stethoscope className="w-6 h-6 text-[#0878D1]" /> Meet Our Healthcare Professionals
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Consult with experienced doctors from medical colleges, hospitals and specialty healthcare centres.
            </p>
          </div>
          <SectionViewAllButton href="/v3/doctors" label="View All Doctors" />
        </div>

        <div
          className="relative md:px-12"
          onMouseEnter={() => setDoctorsPaused(true)}
          onMouseLeave={() => setDoctorsPaused(false)}
          onTouchStart={() => setDoctorsPaused(true)}
          onTouchEnd={() => setDoctorsPaused(false)}
          onFocusCapture={() => setDoctorsPaused(true)}
          onBlurCapture={() => setDoctorsPaused(false)}
        >
          <button
            type="button"
            onClick={() => scrollCarousel(carouselRef, "left")}
            aria-label="Previous doctors"
            className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#092B4C] hover:bg-[#0878D1] text-white ring-4 ring-white shadow-lg items-center justify-center transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            ref={carouselRef}
            className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 no-scrollbar"
          >
            {featuredDoctors.map((docItem) => {
              const photo = getRealPhotoUrl(docItem.image || docItem.profileImage);
              return (
                <div
                  key={docItem.id}
                  className="min-w-0 flex-[0_0_100%] sm:flex-[0_0_calc((100%-16px)/2)] lg:flex-[0_0_calc((100%-32px)/3)] snap-start bg-white border border-[#DCE7F0] rounded-[14px] p-4 shadow-[0_3px_10px_rgba(9,43,76,0.06)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.10)] hover:-translate-y-[3px] transition duration-200 flex flex-col justify-between gap-3.5 overflow-hidden"
                >
                  <div className="flex gap-3.5 items-start">
                    {/* Large 3:4 Portrait */}
                    <div className="w-[120px] sm:w-[136px] aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 bg-[#092B4C] shrink-0 flex items-center justify-center">
                      {photo ? (
                        <img
                          src={photo}
                          alt={docItem.name}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <span className="text-2xl font-black text-white tracking-wider">
                          {getInitials(docItem.name)}
                        </span>
                      )}
                    </div>

                    {/* Readable Details + Green OPD Pill */}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-black text-[#092B4C] text-base leading-snug line-clamp-2">
                        {docItem.name}
                      </h3>
                      <div className="text-xs text-slate-600 mt-1 line-clamp-1">
                        {docItem.qualification || "MBBS / MD"}
                      </div>
                      <span className="inline-block bg-sky-50 text-[#0878D1] border border-sky-200 text-xs font-bold px-2.5 py-0.5 rounded-full mt-2">
                        {docItem.subCategory || docItem.department || "Specialist"}
                      </span>
                      <div className="text-xs font-semibold text-slate-700 mt-2 flex items-center gap-1.5 truncate">
                        <Building2 className="w-3.5 h-3.5 text-[#0878D1] shrink-0" />
                        <span className="truncate">
                          {docItem.hospitalSlugs?.includes("vimsar") ? "VIMSAR, Burla" : "Kishori Global Hospital"}
                        </span>
                      </div>
                      <div className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-md mt-2 max-w-full">
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span className="truncate">{docItem.opdTimings || "OPD: Mon–Sat"}</span>
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/v3/doctors/${docItem.id}`}
                    className="inline-flex items-center justify-center w-full bg-[#092B4C] hover:bg-[#0878D1] text-white text-sm font-bold py-2.5 px-3 rounded-xl transition"
                  >
                    View Profile &rarr;
                  </Link>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollCarousel(carouselRef, "right")}
            aria-label="Next doctors"
            className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#092B4C] hover:bg-[#0878D1] text-white ring-4 ring-white shadow-lg items-center justify-center transition cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* 5. Explore Hospitals (3 Equal-Width Cards Matching Mockup) */}
      <section id="explore-hospitals" className="bg-white border-y border-slate-200 py-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl md:text-3xl font-black text-[#092B4C] flex items-center gap-2">
                <Building2 className="w-6 h-6 text-[#00A99D]" /> Explore Hospitals
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Leading hospitals in your region with multi-specialty care and experienced medical teams.
              </p>
            </div>
            <SectionViewAllButton href="/v3/hospitals" label="All Hospitals" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Equal Card 1: VIMSAR */}
            <Link
              href="/v3/hospitals/vimsar"
              className="bg-[#092B4C] text-white rounded-[14px] overflow-hidden shadow-[0_3px_10px_rgba(9,43,76,0.06)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.14)] hover:-translate-y-[3px] transition duration-200 flex flex-col justify-between group"
            >
              <img
                src="/vimsar/vimsar_hero_building.jpg"
                alt="VIMSAR, Burla"
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-black text-white">VIMSAR, Burla</h3>
                  <p className="text-sm text-slate-300 mt-1 line-clamp-1">
                    Burla, Sambalpur, Odisha &bull; Govt. Medical College
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-teal-300 font-semibold">
                    <span className="inline-flex items-center gap-1"><BedDouble className="w-3.5 h-3.5" /> 1,400+ Beds</span>
                    <span>27+ Depts</span>
                    <span>195+ Doctors</span>
                  </div>
                </div>
                <div className="mt-5">
                  <span className="inline-flex items-center gap-1 bg-white text-[#092B4C] font-bold text-sm px-5 py-2.5 rounded-xl">
                    View Hospital &rarr;
                  </span>
                </div>
              </div>
            </Link>

            {/* Equal Card 2: Kishori Global Hospital */}
            <Link
              href="/v3/hospitals/kishori-global"
              className="bg-white border border-[#DCE7F0] rounded-[14px] overflow-hidden shadow-[0_3px_10px_rgba(9,43,76,0.06)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.10)] hover:-translate-y-[3px] transition duration-200 flex flex-col justify-between group"
            >
              <img
                src="/kishori/New_Buliding_Kishori_Global_1200.jpg"
                alt="Kishori Global Hospital"
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-black text-[#092B4C]">Kishori Global Hospital</h3>
                  <p className="text-sm text-slate-600 mt-1 flex items-center gap-1 line-clamp-1">
                    <MapPin className="w-3.5 h-3.5 text-[#00A99D] shrink-0" /> Bargarh, Odisha &bull; NABH Multispeciality
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-700 font-semibold">
                    <span>24&times;7 ICU &amp; IVF</span>
                    <span>12+ Depts</span>
                    <span>28+ Doctors</span>
                  </div>
                </div>
                <div className="mt-5">
                  <span className="inline-flex items-center gap-1 bg-[#00A99D] text-white font-bold text-sm px-5 py-2.5 rounded-xl">
                    View Hospital &rarr;
                  </span>
                </div>
              </div>
            </Link>

            {/* Equal Card 3: Regional Partner Hospitals */}
            <Link
              href="/v3/hospitals"
              className="bg-white border border-[#DCE7F0] rounded-[14px] overflow-hidden shadow-[0_3px_10px_rgba(9,43,76,0.06)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.10)] hover:-translate-y-[3px] transition duration-200 flex flex-col justify-between group"
            >
              <img
                src="/vimsar/unit_sickle_cell.jpg"
                alt="Regional Cardiac & Trauma Hub"
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-black text-[#092B4C]">Regional Care &amp; Partner Hubs</h3>
                  <p className="text-sm text-slate-600 mt-1 flex items-center gap-1 line-clamp-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0878D1] shrink-0" /> Sambalpur &amp; Western Odisha
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-700 font-semibold">
                    <span>Trauma &amp; Cardiac</span>
                    <span>Diagnostics</span>
                    <span>24&times;7 Emergency</span>
                  </div>
                </div>
                <div className="mt-5">
                  <span className="inline-flex items-center gap-1 bg-[#0878D1] text-white font-bold text-sm px-5 py-2.5 rounded-xl">
                    Explore Hospitals &rarr;
                  </span>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Browse Medical Departments (8 Tiles with Real Counts) */}
      <section id="departments" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-black text-[#092B4C] flex items-center gap-2">
              <LayoutGrid className="w-6 h-6 text-[#0878D1]" /> Browse Medical Departments
            </h2>
            <p className="text-sm text-slate-600 mt-1">Find specialists in leading medical specialties.</p>
          </div>
          <SectionViewAllButton href="/v3/departments" label="All 33+ Departments" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {BASE_DEPARTMENTS.map((dept) => {
            const deptSlug = dept.name.toLowerCase().replace(/&/g, "").replace(/\s+/g, "-").replace(/--+/g, "-");
            return (
            <Link
              key={dept.name}
              href={`/v3/departments/${deptSlug}`}
              className="bg-white border border-[#DCE7F0] rounded-[14px] overflow-hidden shadow-[0_3px_10px_rgba(9,43,76,0.06)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.10)] hover:-translate-y-[3px] hover:border-[#0878D1] transition duration-200 group text-center flex flex-col"
            >
              <img src={dept.image} alt={dept.name} className="w-full h-32 object-cover group-hover:scale-105 transition-transform duration-300" />
              <div className="p-4 flex-1 flex flex-col items-center justify-center gap-2">
                <div className="font-semibold text-[#092B4C] group-hover:text-[#0878D1] text-[14px] sm:text-[15px] leading-snug line-clamp-2 min-h-[2.6rem] flex items-center justify-center transition-colors">
                  {dept.name}
                </div>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#eaf5ff] text-[#0878D1] text-xs font-semibold">
                  {deptCounts[dept.name] || 4} Doctors
                </span>
              </div>
            </Link>
            );
          })}
        </div>
      </section>

      {/* 7. 3 Colored Consultation & Diagnostic Pathway Cards with Seamless Clipart */}
      <section id="consultations" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-gradient-to-br from-teal-50 to-emerald-50/60 border border-teal-200 rounded-2xl p-5 shadow-xs flex items-center justify-between gap-3 overflow-hidden">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-8 h-8 rounded-lg bg-[#00A99D] text-white flex items-center justify-center shrink-0">
                  <Video className="w-4 h-4" />
                </span>
                <h3 className="text-base font-black text-[#092B4C] leading-tight">Online Video Consultation</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Consult with verified doctors from the comfort of your home.
              </p>
              <Link
                href="/v3/online-consultation"
                className="mt-4 inline-flex items-center gap-1.5 bg-[#00A99D] hover:bg-teal-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
              >
                Consult Online &rarr;
              </Link>
            </div>
            <img src="/v3/card-video-consult.jpg" alt="Online Video Consultation" className="w-32 h-28 rounded-xl object-cover shrink-0 mix-blend-multiply" />
          </div>

          <div className="bg-gradient-to-br from-indigo-50 to-sky-50/60 border border-indigo-200 rounded-2xl p-5 shadow-xs flex items-center justify-between gap-3 overflow-hidden">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-4 h-4" />
                </span>
                <h3 className="text-base font-black text-[#092B4C] leading-tight">In-Clinic / Hospital OPD</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Book in-person appointment or check hospital OPD schedules.
              </p>
              <Link
                href="/contact"
                className="mt-4 inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
              >
                Book OPD Visit &rarr;
              </Link>
            </div>
            <img src="/v3/card-clinic-opd.jpg" alt="In-Clinic Hospital OPD" className="w-32 h-28 rounded-xl object-cover shrink-0 mix-blend-multiply" />
          </div>

          <div className="bg-gradient-to-br from-rose-50 to-pink-50/60 border border-rose-200 rounded-2xl p-5 shadow-xs flex items-center justify-between gap-3 overflow-hidden">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <FlaskConical className="w-4 h-4" />
                </span>
                <h3 className="text-base font-black text-[#092B4C] leading-tight">Diagnostic Tests &amp; Scans</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Find diagnostic centres, compare tests and book lab visits.
              </p>
              <Link
                href="/v3/diagnostics"
                className="mt-4 inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
              >
                Book a Test &rarr;
              </Link>
            </div>
            <img src="/v3/card-diagnostics.jpg" alt="Diagnostic Tests and Scans" className="w-32 h-28 rounded-xl object-cover shrink-0 mix-blend-multiply" />
          </div>
        </div>
      </section>

      {/* Featured Healthcare Partners + AdSense Leaderboard */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: "Featured Hospital Partner",
              desc: "Priority hospital spotlight across Odisha",
              icon: Building2,
              cardCls: "bg-gradient-to-br from-sky-50 to-white border-sky-200 hover:border-[#0878D1]",
              iconCls: "bg-[#0878D1] text-white",
              tagCls: "text-[#0878D1]",
              btnCls: "bg-[#0878D1] hover:bg-sky-700 text-white",
            },
            {
              title: "Featured Diagnostic Center",
              desc: "MRI, CT & NABL lab promotions",
              icon: FlaskConical,
              cardCls: "bg-gradient-to-br from-indigo-50 to-white border-indigo-200 hover:border-indigo-500",
              iconCls: "bg-indigo-600 text-white",
              tagCls: "text-indigo-700",
              btnCls: "bg-indigo-600 hover:bg-indigo-700 text-white",
            },
            {
              title: "Featured Pharmacy / Wellness",
              desc: "24×7 medicine delivery partner",
              icon: Sparkles,
              cardCls: "bg-gradient-to-br from-teal-50 to-white border-teal-200 hover:border-[#00A99D]",
              iconCls: "bg-[#00A99D] text-white",
              tagCls: "text-[#00A99D]",
              btnCls: "bg-[#00A99D] hover:bg-teal-700 text-white",
            },
          ].map((p) => {
            const Icon = p.icon;
            return (
              <Link
                key={p.title}
                href="/contact"
                className={`border rounded-2xl p-4 shadow-xs hover:shadow-md transition flex items-center justify-between gap-3 ${p.cardCls}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${p.iconCls}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className={`text-[10px] font-black uppercase tracking-wider ${p.tagCls}`}>Featured Partner</div>
                    <div className="font-bold text-[#092B4C] text-sm truncate">{p.title}</div>
                    <div className="text-[11px] text-slate-600 truncate">{p.desc}</div>
                  </div>
                </div>
                <span className={`text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition ${p.btnCls}`}>
                  Explore &rarr;
                </span>
              </Link>
            );
          })}
        </div>

        <div className="bg-gradient-to-r from-sky-50/80 via-white to-teal-50/80 border border-sky-200 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="bg-sky-100 text-[#0878D1] text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full">
              Sponsored
            </span>
            <span className="text-xs font-bold text-[#092B4C]">
              Healthcare Partner &amp; Google AdSense Leaderboard (728&times;90 / 320&times;100)
            </span>
          </div>
          <Link href="/contact" className="text-xs font-bold text-[#0878D1] hover:underline">
            Partner With DehaPa &rarr;
          </Link>
        </div>
      </section>

      {/* 8. Mockup-Style Doctor Registration Banner */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6">
        <div className="bg-gradient-to-r from-[#092B4C] via-[#0c4a6e] to-[#0878D1] text-white rounded-3xl overflow-hidden shadow-lg grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-3 hidden lg:block h-full">
            <img
              src="/v3/banner-doctors.jpg"
              alt="Join DehaPa as a Doctor"
              className="w-full h-full max-h-56 object-cover object-top"
            />
          </div>
          <div className="lg:col-span-6 p-6 md:p-8">
            <h2 className="text-2xl md:text-3xl font-black text-[#f6df8d]">
              Your Professional Profile Is Your Digital Identity
            </h2>
            <p className="text-sm text-slate-200 mt-2">
              Join DEHAPA to showcase your expertise, connect with more patients and manage your consultations &mdash; online and offline.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-white">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Verified Profile</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> More Patient Reach</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Appointment Management</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Teleconsultation</span>
            </div>
            <p className="text-xs text-sky-200 mt-3">
              Already listed on DEHAPA? Visit your profile page to claim and manage it.
            </p>
          </div>
          <div className="lg:col-span-3 p-6 md:p-8 flex flex-col gap-3">
            <Link
              href="/join?role=doctor"
              className="inline-flex items-center justify-center gap-2 bg-[#facc15] hover:bg-amber-300 text-[#092B4C] font-black text-sm px-6 py-3.5 rounded-xl shadow-md transition"
            >
              Join as Doctor <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/portal/doctor/express"
              className="inline-flex items-center justify-center gap-2 bg-slate-900/60 hover:bg-slate-900 text-white font-bold text-sm px-6 py-3 rounded-xl border border-white/20 transition"
            >
              <LayoutDashboard className="w-4 h-4" /> Doctor Login
            </Link>
          </div>
        </div>
      </section>

      {/* 9. Official ISBN Medical & Wisdom Books Carousel (Below Healthcare Journey) */}
      {isSectionVisible("health_library") && (
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <span className="inline-block bg-teal-50 text-[#00A99D] border border-teal-200 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1.5">
              Health Library
            </span>
            <h2 className="text-2xl md:text-3xl font-black text-[#092B4C] flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-[#00A99D]" /> DehaPa Official ISBN Books
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              71+ free online chapters &amp; official print editions published by Shyam Dash Creation.
            </p>
          </div>
          <SectionViewAllButton href="/v3/guides" label="Read All Free Guides" />
        </div>

        <div
          className="relative md:px-12"
          onMouseEnter={() => setBooksPaused(true)}
          onMouseLeave={() => setBooksPaused(false)}
          onTouchStart={() => setBooksPaused(true)}
          onTouchEnd={() => setBooksPaused(false)}
          onFocusCapture={() => setBooksPaused(true)}
          onBlurCapture={() => setBooksPaused(false)}
        >
          <button
            type="button"
            onClick={() => scrollCarousel(booksCarouselRef, "left")}
            aria-label="Previous books"
            className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#092B4C] hover:bg-[#0878D1] text-white ring-4 ring-white shadow-lg items-center justify-center transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            ref={booksCarouselRef}
            className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 no-scrollbar"
          >
            {books
              .filter((book) => !HIDDEN_BOOK_SLUGS.has(book.slug))
              .map((book) => {
                const meta = V3_TIER1_BOOKS.find((b) => b.slug === book.slug);
                const bookHref = meta?.href || book.href;
                const bookAuthor = meta?.author || book.author;
                const bookSubtitle = meta?.subtitle || "Doctor-authored patient & clinical guide from DEHAPA Medical Series.";
                return (
              <div
                key={book.slug}
                className="min-w-0 flex-[0_0_100%] lg:flex-[0_0_calc((100%-20px)/2)] snap-start bg-white border border-[#DCE7F0] rounded-[14px] p-4 sm:p-5 shadow-[0_3px_10px_rgba(9,43,76,0.06)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.10)] hover:-translate-y-[3px] transition duration-200 flex flex-col justify-between gap-3.5 overflow-hidden"
              >
                {/* Zone 1: Full-Width Tag & Bold Book Title */}
                <div>
                  <span className="inline-block bg-teal-50 text-[#00A99D] text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                    {book.tag}
                  </span>
                  <h3 className="font-black text-[#092B4C] text-lg sm:text-xl mt-1.5 leading-snug">
                    {book.title}
                  </h3>
                </div>

                {/* Zone 2: Tall 2:3 Front Cover (Left) + Bold Subtitle & Author (Right) */}
                <div className="flex gap-4 sm:gap-5 items-start flex-1">
                  <div className="w-[136px] sm:w-[164px] aspect-[2/3] shrink-0 rounded-xl overflow-hidden border border-[#DCE7F0] shadow-md bg-slate-100">
                    <img
                      src={book.front}
                      alt={`${book.title} Front Cover`}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    <p className="text-xs sm:text-sm font-semibold text-[#102A43] leading-relaxed">
                      {bookSubtitle}
                    </p>
                    <div className="text-xs sm:text-sm font-extrabold text-[#0878D1]">
                      By {bookAuthor}
                    </div>
                    <div className="text-xs text-slate-500">
                      ISBN: {book.isbn}
                      {book.mrp ? <> &bull; <strong className="text-[#092B4C]">{book.mrp}</strong></> : null}
                    </div>
                  </div>
                </div>

                {/* Zone 3: Full-Width 2-Tab Action Bar */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href={bookHref}
                    className="text-center bg-[#092B4C] hover:bg-[#0878D1] text-white text-xs sm:text-sm font-bold py-2.5 px-3 rounded-[9px] transition whitespace-nowrap"
                  >
                    Read Free &rarr;
                  </Link>
                  <Link
                    href={`/contact?book=${encodeURIComponent(book.title)}`}
                    className="text-center bg-white hover:bg-amber-50 text-[#092B4C] border border-amber-400 text-xs sm:text-sm font-bold py-2.5 px-3 rounded-[9px] transition whitespace-nowrap"
                  >
                    Order Book
                  </Link>
                </div>
              </div>
                );
              })}
          </div>

          <button
            type="button"
            onClick={() => scrollCarousel(booksCarouselRef, "right")}
            aria-label="Next books"
            className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#092B4C] hover:bg-[#0878D1] text-white ring-4 ring-white shadow-lg items-center justify-center transition cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </section>
      )}

      {/* Sticky Mobile App Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-lg grid grid-cols-5 py-2 px-1 text-center">
        <Link href="/v3" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-[#0878D1]">
          <Home className="w-4 h-4" /> Home
        </Link>
        <Link href="/v3/doctors" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-600">
          <Stethoscope className="w-4 h-4" /> Doctors
        </Link>
        <Link href="/v3/online-consultation" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-600">
          <Video className="w-4 h-4" /> Consult
        </Link>
        <Link href="/v3/emergency" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-[#DC3545]">
          <Ambulance className="w-4 h-4" /> Emergency
        </Link>
        <Link href="/portal" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-600">
          <User className="w-4 h-4" /> Portal
        </Link>
      </div>
    </div>
  );
}
