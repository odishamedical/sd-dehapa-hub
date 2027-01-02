"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  BookOpen,
  Stethoscope,
  ShieldCheck,
  SlidersHorizontal,
  X,
  ArrowRight,
  HeartPulse,
  Sparkles,
  FileText,
} from "lucide-react";
import { ALL_V3_BOOKS } from "@/data/v3Books";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";

interface LibraryBook {
  slug: string;
  tag: string;
  title: string;
  subtitle: string;
  author: string;
  isbn: string;
  mrp: string;
  front: string;
  back: string;
  href: string;
  deptHref: string;
  deptLabel: string;
  chaptersCount: number;
}

const LIBRARY_BOOKS: LibraryBook[] = [
  {
    slug: "pregnancy-and-motherhood",
    tag: "Maternity & Obstetrics",
    title: "Pregnancy and Motherhood",
    subtitle: "The Complete Indian Family Guide from Pre-Conception to Newborn Care",
    author: "Dr. Pyarilal Tripathy",
    isbn: "978-81-186300-3-6",
    mrp: "₹700/-",
    front: "/kishori/Pregnancy_and_Motherhood_Front_Cover_300DPI_420.jpg",
    back: "/kishori/Pregnancy_and_Motherhood_Back_Cover_300DPI_420.jpg",
    href: "/v3/guides/pregnancy-and-motherhood",
    deptHref: "/v3/departments/obstetrics-gynaecology",
    deptLabel: "Obs & Gynae Doctors",
    chaptersCount: 36,
  },
  {
    slug: "the-complete-fertility-guide",
    tag: "Fertility & Reproductive",
    title: "The Complete Fertility Guide",
    subtitle: "Science-Backed Answers on Ovulation, IVF, Male Factor & Hope",
    author: "Dr. Pyarilal Tripathy",
    isbn: "978-81-186300-2-9",
    mrp: "₹700/-",
    front: "/kishori/The_Complete_Fertility_Guide_Front_Cover_300DPI_420.jpg",
    back: "/kishori/The_Complete_Fertility_Guide_Back_Cover_300DPI_420.jpg",
    href: "/v3/guides/the-complete-fertility-guide",
    deptHref: "/v3/departments/ivf-fertility",
    deptLabel: "IVF & Fertility Doctors",
    chaptersCount: 34,
  },
  {
    slug: "the-diabetes-lifestyle-blueprint",
    tag: "Diabetes & Metabolic",
    title: "The Diabetes Lifestyle Blueprint",
    subtitle: "Managing Blood Sugar, Indian Kitchen Nutrition & Long-Term Health",
    author: "DehaPa Medical Series",
    isbn: "978-81-182270-7-6",
    mrp: "₹700/-",
    front: "/v3/books/diabetes_blueprint_front.jpg",
    back: "/v3/books/diabetes_blueprint_back.jpg",
    href: "/guides",
    deptHref: "/v3/departments/endocrinology",
    deptLabel: "Diabetes & Endocrine",
    chaptersCount: 27,
  },
  {
    slug: "defeating-diabetes",
    tag: "Diabetes & Metabolic",
    title: "Defeating Diabetes",
    subtitle: "Clinical Patient Guide to HbA1c, Medicines, Heart & Kidney Safety",
    author: "DehaPa Medical Series",
    isbn: "978-81-182270-8-3",
    mrp: "₹700/-",
    front: "/v3/books/defeating_diabetes_front.jpg",
    back: "/v3/books/defeating_diabetes_back.jpg",
    href: "/guides",
    deptHref: "/v3/departments/general-medicine",
    deptLabel: "Medicine Specialists",
    chaptersCount: 27,
  },
  {
    slug: "the-complete-life-gita",
    tag: "Wisdom & Healing",
    title: "The Complete Life Gita",
    subtitle: "Mindset, Emotional Resilience & Clarity for Patients and Families",
    author: "Shyam Sundar Dash",
    isbn: "978-81-186300-1-2",
    mrp: "₹700/-",
    front: "/v3/books/life_gita_front.jpg",
    back: "/v3/books/life_gita_back.jpg",
    href: "/guides",
    deptHref: "/v3/departments/psychiatry",
    deptLabel: "Mental Health & Mind",
    chaptersCount: 18,
  },
  {
    slug: "beyond-the-leaf",
    tag: "Botanical & Wellness",
    title: "Beyond the Leaf",
    subtitle: "Botanical Science, Medicinal Plants & Holistic Wellness Careers",
    author: "Dr. Anirudha Kumar Khillar",
    isbn: "978-81-186300-0-5",
    mrp: "₹700/-",
    front: "/v3/books/beyond_leaf_front.jpg",
    back: "/v3/books/beyond_leaf_back.jpg",
    href: "/v3/guides/beyond-the-leaf",
    deptHref: "/v3/departments/community-medicine",
    deptLabel: "Preventive Health",
    chaptersCount: 1,
  },
];

const HEALTH_SUBJECTS = [
  {
    title: "Heart & Blood Pressure",
    desc: "ECG, Cath Lab, Cholesterol & BP",
    image: "/vimsar/depts/dept_cardiology.jpg",
    href: "/v3/departments/cardiology",
  },
  {
    title: "Diabetes & Lifestyle",
    desc: "HbA1c, Diet, Insulin & Kidney Care",
    image: "/v3/depts/dept_endocrinology.jpg",
    href: "/v3/departments/endocrinology",
  },
  {
    title: "Pregnancy & Maternity",
    desc: "Antenatal Scans, Schemes & Delivery",
    image: "/vimsar/depts/dept_obs_gynae.jpg",
    href: "/v3/departments/obstetrics-gynaecology",
  },
  {
    title: "Brain, Spine & Nerve",
    desc: "Stroke, Migraine, Disc & Neuro Care",
    image: "/vimsar/depts/dept_neurology.jpg",
    href: "/v3/departments/neurology",
  },
];

const SUBJECT_TAGS = [
  "Maternity & Obstetrics",
  "Fertility & Reproductive",
  "Cardiology & Heart",
  "Neurology & Spine",
  "Diabetes & Metabolic",
  "General Surgery",
  "Kidney & Renal",
  "Oncology & Cancer",
  "Eye Care",
  "Clinical & Nursing",
  "Wisdom & Healing",
  "Botanical & Wellness",
];

function GuidesLibraryInner() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [audienceTab, setAudienceTab] = useState<"all" | "patient" | "professional" | "wellness">("all");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [onlyFreeOnline, setOnlyFreeOnline] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [hiddenSlugs, setHiddenSlugs] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/v3/public/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg && Array.isArray(cfg.hiddenBookSlugs)) {
          setHiddenSlugs(cfg.hiddenBookSlugs);
        }
      })
      .catch(() => {});
  }, []);

  const toggleTag = (val: string) => {
    setSelectedTags((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const clearFilters = () => {
    setQuery("");
    setAudienceTab("all");
    setSelectedTags([]);
    setOnlyFreeOnline(false);
  };

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_V3_BOOKS.filter((b) => {
      if (hiddenSlugs.includes(b.slug)) return false;
      const aud = b.audience || "patient";
      if (audienceTab !== "all" && aud !== audienceTab) return false;
      if (q) {
        const hay = `${b.title} ${b.subtitle} ${b.tag} ${b.author} ${b.isbn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedTags.length > 0 && !selectedTags.includes(b.tag)) return false;
      if (onlyFreeOnline && !b.hasOnlineReader) return false;
      return true;
    });
  }, [query, audienceTab, selectedTags, onlyFreeOnline, hiddenSlugs]);

  const featuredChapters = [
    {
      bookSlug: "pregnancy-and-motherhood",
      bookTitle: "Pregnancy and Motherhood",
      slug: "chapter-01-who-should-read-this-book",
      title: "Who Should Read This Book?",
      excerpt: "A calm, practical companion for Indian expectant mothers and families.",
    },
    {
      bookSlug: "a-patients-guide-to-heart-health",
      bookTitle: "A Patient's Guide to Heart Health",
      slug: "chapter-07-cath-lab-clarity",
      title: "Cath Lab Clarity: Angiography, FFR, OCT & IVUS",
      excerpt: "Understanding modern coronary imaging and stent decisions clearly.",
    },
    {
      bookSlug: "surgery-made-simple",
      bookTitle: "Surgery Made Simple",
      slug: "chapter-01-who-should-read-this-book",
      title: "Who Should Read This Book?",
      excerpt: "Replacing pre-surgery fear with clear preparation and recovery guidance.",
    },
    {
      bookSlug: "clinical-survival-guide-doctors",
      bookTitle: "The Clinical Survival Guide for Young Doctors",
      slug: "chapter-01-the-first-ward-round",
      title: "The First Ward Round & Clinical Priorities",
      excerpt: "Practical ward survival protocols for interns and young physicians.",
    },
  ];

  const hasActiveFilters = Boolean(query.trim() || selectedTags.length > 0 || onlyFreeOnline);

  const FilterPanel = (
    <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-4 shadow-[0_4px_14px_rgba(9,43,76,0.06)] space-y-4">
      <div className="flex items-center justify-between border-b border-[#EDF3F8] pb-3">
        <span className="font-black text-[#092B4C] text-base">Filter Library</span>
        {hasActiveFilters && (
          <button type="button" onClick={clearFilters} className="text-xs font-bold text-[#0878D1] hover:underline cursor-pointer">
            Clear All
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="text-xs font-black text-[#092B4C] uppercase tracking-wider">Health Subject</div>
        {SUBJECT_TAGS.map((tag) => (
          <label key={tag} className="flex items-center gap-2.5 text-[13.5px] text-[#102A43] cursor-pointer">
            <input
              type="checkbox"
              checked={selectedTags.includes(tag)}
              onChange={() => toggleTag(tag)}
              className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
            />
            <span>{tag}</span>
          </label>
        ))}
      </div>

      <div className="border-t border-[#EDF3F8] pt-3">
        <label className="flex items-center gap-2.5 text-[13.5px] text-[#102A43] cursor-pointer">
          <input
            type="checkbox"
            checked={onlyFreeOnline}
            onChange={(e) => setOnlyFreeOnline(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-[#0878D1] shrink-0"
          />
          <span>Free Online Reader Available</span>
        </label>
      </div>

      <div className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-xl p-3.5 text-xs space-y-2">
        <div className="font-black text-[#092B4C] flex items-center gap-1.5">
          <Stethoscope className="w-4 h-4 text-[#00A99D]" /> Need a Specialist?
        </div>
        <p className="text-[#52677D] leading-relaxed">
          Every health guide connects directly to verified doctors &amp; hospitals across Odisha.
        </p>
        <Link href="/v3/doctors" className="inline-block font-bold text-[#0878D1] hover:underline">
          Find Doctors &rarr;
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav breadcrumbs={[{ label: "Health Library" }]} />

      {/* Sky-Blue Health Library Hero */}
      <section className="bg-gradient-to-br from-[#e0f2fe] via-[#bae6fd]/50 to-[#f0f9ff] border-b border-sky-200/70">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 bg-white text-[#00A99D] border border-teal-200 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full mb-2">
                <BookOpen className="w-3.5 h-3.5" /> DEHAPA Health Library
              </span>
              <h1 className="text-3xl md:text-5xl font-black text-[#092B4C] leading-tight">
                Health Guides &amp; <span className="text-[#0878D1]">ISBN Books</span>
              </h1>
              <p className="text-sm md:text-[15px] text-[#52677D] mt-2.5 leading-relaxed">
                Free doctor-authored medical chapters, patient survival manuals, and official ISBN books published by Shyam Dash Creation.
              </p>
            </div>

            <div className="lg:col-span-4 flex justify-center">
              <img
                src="/v3/departments-directory-hero.jpg"
                alt="DEHAPA Health Library"
                className="w-full max-w-sm h-44 object-cover rounded-2xl mix-blend-multiply"
              />
            </div>

            <div className="lg:col-span-3 space-y-2 hidden sm:block">
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-[#0878D1] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">71+ Free Chapters</div>
                  <div className="text-xs text-[#52677D]">Read online anytime</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#00A99D] shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Doctor-Authored</div>
                  <div className="text-xs text-[#52677D]">Indian clinical &amp; scheme guides</div>
                </div>
              </div>
              <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-white shadow-xs flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-black text-[#092B4C]">Official ISBN Prints</div>
                  <div className="text-xs text-[#52677D]">Published by Shyam Dash Creation</div>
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
                placeholder="Search health subject, book title, author, or ISBN (e.g. Diabetes, Pregnancy, Fertility)..."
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

      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8">
        {/* Browse by Health Subject */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg sm:text-xl font-black text-[#092B4C] flex items-center gap-2">
              <HeartPulse className="w-5 h-5 text-[#00A99D]" /> Browse by Health Subject
            </h2>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/v3/conditions" className="text-xs font-bold text-[#00A99D] hover:underline">
                Browse A–Z Condition Guides &rarr;
              </Link>
              <Link href="/v3/departments" className="text-xs font-bold text-[#0878D1] hover:underline">
                Explore All 33+ Specialties &rarr;
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {HEALTH_SUBJECTS.map((subj) => (
              <Link
                key={subj.title}
                href={subj.href}
                className="bg-white border border-[#D6E7F3] hover:border-[#0878D1] rounded-[14px] overflow-hidden shadow-[0_3px_10px_rgba(9,43,76,0.06)] hover:-translate-y-[2px] transition group flex flex-col"
              >
                <div className="aspect-video w-full bg-slate-100 overflow-hidden">
                  <img src={subj.image} alt={subj.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
                <div className="p-3.5">
                  <div className="font-black text-[#092B4C] text-sm group-hover:text-[#0878D1]">{subj.title}</div>
                  <div className="text-xs text-[#52677D] mt-0.5">{subj.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Books Grid + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="hidden lg:block lg:col-span-3 sticky top-4">{FilterPanel}</aside>

          <div className="lg:col-span-9 space-y-6 min-w-0">
            <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-4 shadow-[0_4px_14px_rgba(9,43,76,0.05)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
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
                      DEHAPA Digital Health &amp; Clinical Library ({filteredBooks.length})
                    </h2>
                    <p className="text-xs text-[#52677D] mt-0.5">
                      Free patient survival guides, clinical handbooks for doctors &amp; nurses, and wellness books.
                    </p>
                  </div>
                </div>
              </div>

              {/* Dual-Audience Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
                {[
                  { id: "all", label: `All Guides (${ALL_V3_BOOKS.length})` },
                  { id: "patient", label: `For Patients & Families (${ALL_V3_BOOKS.filter((b) => (b.audience || "patient") === "patient").length})` },
                  { id: "professional", label: `For Doctors & Nurses (${ALL_V3_BOOKS.filter((b) => b.audience === "professional").length})` },
                  { id: "wellness", label: `Wellness & Philosophy (${ALL_V3_BOOKS.filter((b) => b.audience === "wellness").length})` },
                ].map((tab) => {
                  const active = audienceTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAudienceTab(tab.id as any)}
                      style={active ? { background: "linear-gradient(135deg, #0878D1, #005BA8)" } : undefined}
                      className={`px-3.5 py-2 rounded-[10px] text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                        active
                          ? "text-white border-transparent shadow-xs"
                          : "bg-[#F4F9FD] text-[#092B4C] border-[#D6E7F3] hover:bg-sky-50"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredBooks.length === 0 ? (
              <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-10 text-center">
                <p className="text-base font-bold text-[#092B4C]">No matching books found</p>
                <button type="button" onClick={clearFilters} className="mt-3 bg-[#0878D1] text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer">
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
                {filteredBooks.map((book) => (
                  <div
                    key={book.slug}
                    className="h-full bg-white border border-[#D6E7F3] rounded-[14px] p-4 sm:p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.11)] transition flex flex-col justify-between gap-3.5"
                  >
                    {/* Zone 1: Full-Width Tag & Bold Book Title */}
                    <div>
                      <span className="inline-block bg-teal-50 text-[#00A99D] text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                        {book.tag}
                      </span>
                      <h3 className="font-black text-[#092B4C] text-lg sm:text-xl mt-1.5 leading-snug">{book.title}</h3>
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
                          {book.subtitle}
                        </p>
                        <div className="text-xs sm:text-sm font-extrabold text-[#0878D1]">
                          By {book.author}
                        </div>
                        <div className="text-xs text-[#52677D]">
                          {book.isbn ? (
                            <>
                              ISBN: {book.isbn}
                              {book.mrp ? <> &bull; <strong className="text-[#092B4C]">{book.mrp}</strong></> : null}
                            </>
                          ) : (
                            <span>Free Online Digital Edition</span>
                          )}
                        </div>
                        <Link href={book.deptHref} className="inline-flex items-center gap-1 text-xs font-bold text-[#0878D1] hover:underline pt-1">
                          <Stethoscope className="w-3.5 h-3.5" /> Find {book.deptLabel} &rarr;
                        </Link>
                      </div>
                    </div>

                    {/* Zone 3: Full-Width 2-Tab Action Bar */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <Link
                        href={book.href}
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
                ))}
              </div>
            )}

            {/* Popular Free Chapters */}
            <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.06)] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base sm:text-lg font-black text-[#092B4C] flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#0878D1]" /> Popular Free Chapters
                </h3>
                <Link href="/guides" className="text-xs font-bold text-[#0878D1] hover:underline">
                  All Chapters &rarr;
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {featuredChapters.map((ch) => (
                  <Link
                    key={ch.bookSlug + ch.slug}
                    href={`/v3/guides/${ch.bookSlug}/${ch.slug}`}
                    className="bg-[#F8FBFE] hover:bg-[#EAF4FF] border border-[#D6E7F3] rounded-xl p-3.5 transition flex flex-col justify-between gap-1.5"
                  >
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#00A99D]">{ch.bookTitle}</span>
                    <div className="font-bold text-[#092B4C] text-sm leading-snug">{ch.title}</div>
                    <p className="text-xs text-[#52677D] line-clamp-2">{ch.excerpt}</p>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0878D1] mt-1">
                      Read Chapter <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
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

export default function V3GuidesLibraryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FC]" />}>
      <GuidesLibraryInner />
    </Suspense>
  );
}
