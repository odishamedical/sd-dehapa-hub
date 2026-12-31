"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Stethoscope,
  ClipboardCheck,
  Sparkles,
  AlertCircle,
  PhoneCall,
} from "lucide-react";
import { ALL_V3_BOOKS, V3_TIER1_BOOKS, HIDDEN_BOOK_SLUGS } from "@/data/v3Books";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { CollapsibleAdSlot } from "@/components/v3/CollapsibleAdSlot";

type Block = { type: string; text: string };

interface ParsedSections {
  mainBlocks: { sectionTitle?: string; kind: "normal" | "story"; items: Block[] }[];
  mythsFacts: { myth: string; fact: string }[];
  redFlags: string[];
  faqs: { q: string; a: string }[];
  doctorChecklist: string[];
}

function parseChapterBlocks(blocks: Block[]): ParsedSections {
  const mainBlocks: ParsedSections["mainBlocks"] = [];
  const mythsFacts: { myth: string; fact: string }[] = [];
  const redFlags: string[] = [];
  const faqs: { q: string; a: string }[] = [];
  const doctorChecklist: string[] = [];

  let mode: "main" | "myth" | "redflag" | "faq" | "doctor" = "main";
  let currentGroup: { sectionTitle?: string; kind: "normal" | "story"; items: Block[] } = {
    kind: "normal",
    items: [],
  };
  let pendingMyth = "";
  let pendingQ = "";

  blocks.forEach((b, idx) => {
    const txt = (b.text || "").trim();
    if (!txt) return;

    // Skip duplicate top H1 if it matches chapter title
    if (idx === 0 && b.type === "h") return;

    if (b.type === "h") {
      const low = txt.toLowerCase();
      if (low === "patient empowerment" || low === "deep dive: indian clinical reality") {
        return;
      }
      if (low.includes("myth vs. fact") || low.includes("myth vs fact")) {
        mode = "myth";
        return;
      }
      if (low.includes("the red flags") || low === "red flags") {
        mode = "redflag";
        return;
      }
      if (low.includes("frequently asked questions") || low === "faq") {
        mode = "faq";
        return;
      }
      if (low.includes("what to tell your doctor")) {
        mode = "doctor";
        return;
      }

      mode = "main";
      if (currentGroup.items.length > 0 || currentGroup.sectionTitle) {
        mainBlocks.push(currentGroup);
      }
      const isStory = low.startsWith("patient story") || low.startsWith("in my opd");
      currentGroup = { sectionTitle: txt, kind: isStory ? "story" : "normal", items: [] };
      return;
    }

    if (mode === "myth") {
      if (txt.startsWith("Myth:")) {
        pendingMyth = txt.replace(/^Myth:\s*/i, "");
      } else if (txt.startsWith("Fact:")) {
        mythsFacts.push({
          myth: pendingMyth || "Common misconception",
          fact: txt.replace(/^Fact:\s*/i, ""),
        });
        pendingMyth = "";
      } else {
        mythsFacts.push({ myth: "", fact: txt });
      }
      return;
    }

    if (mode === "redflag") {
      redFlags.push(txt);
      return;
    }

    if (mode === "faq") {
      if (txt.startsWith("Q:")) {
        pendingQ = txt.replace(/^Q:\s*/i, "");
      } else if (txt.startsWith("A:")) {
        faqs.push({
          q: pendingQ || "Patient Question",
          a: txt.replace(/^A:\s*/i, ""),
        });
        pendingQ = "";
      } else if (faqs.length > 0) {
        faqs[faqs.length - 1].a += " " + txt;
      }
      return;
    }

    if (mode === "doctor") {
      doctorChecklist.push(txt);
      return;
    }

    currentGroup.items.push(b);
  });

  if (currentGroup.items.length > 0 || currentGroup.sectionTitle) {
    mainBlocks.push(currentGroup);
  }

  return { mainBlocks, mythsFacts, redFlags, faqs, doctorChecklist };
}

const ALL_LIBRARY_BOOKS = [
  {
    slug: "pregnancy-and-motherhood",
    title: "Pregnancy and Motherhood",
    subtitle: "The Complete Indian Family Guide from Pre-Conception to Newborn Care",
    author: "Dr. Pyarilal Tripathy",
    isbn: "978-81-186300-3-6",
    mrp: "₹700/-",
    front: "/kishori/Pregnancy_and_Motherhood_Front_Cover_300DPI_420.jpg",
    href: "/v3/guides/pregnancy-and-motherhood",
    chaptersCount: 36,
  },
  {
    slug: "the-complete-fertility-guide",
    title: "The Complete Fertility Guide",
    subtitle: "Science-Backed Answers on Ovulation, IVF, Male Factor & Hope",
    author: "Dr. Pyarilal Tripathy",
    isbn: "978-81-186300-2-9",
    mrp: "₹700/-",
    front: "/kishori/The_Complete_Fertility_Guide_Front_Cover_300DPI_420.jpg",
    href: "/v3/guides/the-complete-fertility-guide",
    chaptersCount: 34,
  },
  {
    slug: "the-diabetes-lifestyle-blueprint",
    title: "The Diabetes Lifestyle Blueprint",
    subtitle: "Managing Blood Sugar, Indian Kitchen Nutrition & Long-Term Health",
    author: "DehaPa Medical Series",
    isbn: "978-81-182270-7-6",
    mrp: "₹700/-",
    front: "/v3/books/diabetes_blueprint_front.jpg",
    href: "/v3/guides",
    chaptersCount: 27,
  },
  {
    slug: "defeating-diabetes",
    title: "Defeating Diabetes",
    subtitle: "Clinical Patient Guide to HbA1c, Medicines, Heart & Kidney Safety",
    author: "DehaPa Medical Series",
    isbn: "978-81-182270-8-3",
    mrp: "₹700/-",
    front: "/v3/books/defeating_diabetes_front.jpg",
    href: "/v3/guides",
    chaptersCount: 27,
  },
  {
    slug: "the-complete-life-gita",
    title: "The Complete Life Gita",
    subtitle: "Mindset, Emotional Resilience & Clarity for Patients and Families",
    author: "Shyam Sundar Dash",
    isbn: "978-81-186300-1-2",
    mrp: "₹700/-",
    front: "/v3/books/life_gita_front.jpg",
    href: "/v3/guides",
    chaptersCount: 18,
  },
  {
    slug: "beyond-the-leaf",
    title: "Beyond the Leaf",
    subtitle: "Botanical Science, Medicinal Plants & Holistic Wellness Careers",
    author: "Dr. Anirudha Kumar Khillar",
    isbn: "978-81-186300-0-5",
    mrp: "₹700/-",
    front: "/v3/books/beyond_leaf_front.jpg",
    href: "/v3/guides/beyond-the-leaf",
    chaptersCount: 1,
  },
];

const BOOK_DEPT: Record<
  string,
  {
    href: string;
    label: string;
    front: string;
    authorPhoto?: string;
    authorRole?: string;
    authorId?: string;
  }
> = {
  "pregnancy-and-motherhood": {
    href: "/v3/departments/obstetrics-gynaecology",
    label: "Obs & Gynae Specialists",
    front: "/kishori/Pregnancy_and_Motherhood_Front_Cover_300DPI_420.jpg",
    authorPhoto: "/kishori/Dr._Pyarilal_Tripathy_380.jpg",
    authorRole: "Chief Fertility Expert • MBBS, MD (O&G)",
    authorId: "dr-pyarilal-tripathy",
  },
  "the-complete-fertility-guide": {
    href: "/v3/departments/ivf-fertility",
    label: "IVF & Fertility Specialists",
    front: "/kishori/The_Complete_Fertility_Guide_Front_Cover_300DPI_420.jpg",
    authorPhoto: "/kishori/Dr._Pyarilal_Tripathy_380.jpg",
    authorRole: "Chief Fertility Expert • MBBS, MD (O&G)",
    authorId: "dr-pyarilal-tripathy",
  },
  "beyond-the-leaf": {
    href: "/v3/departments/community-medicine",
    label: "Preventive Health",
    front: "/v3/books/beyond_leaf_front.jpg",
    authorRole: "Botanical & Wellness Author",
  },
};

export default function ChapterReaderClient({
  bookSlug,
  payload,
}: {
  bookSlug: string;
  payload: any;
}) {
  const book = payload?.book || null;
  const chapter = payload?.chapter || null;
  const chapterIndex = payload?.chapterIndex ?? -1;
  const prevChapter = payload?.prevChapter || null;
  const nextChapter = payload?.nextChapter || null;

  const deptMeta = useMemo(
    () => ALL_V3_BOOKS.find((b) => b.slug === bookSlug),
    [bookSlug]
  );

  const parsed = useMemo(
    () => (chapter?.blocks ? parseChapterBlocks(chapter.blocks) : null),
    [chapter]
  );

  if (!book || !chapter || !parsed) {
    return (
      <div className="min-h-screen bg-[#F3F8FC]">
        <V3SubNav
          breadcrumbs={[
            { label: "Health Library", href: "/v3/guides" },
            { label: "Chapter Not Found" },
          ]}
        />
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-[#D6E7F3] rounded-2xl p-8 shadow-sm">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h1 className="text-xl font-black text-[#092B4C]">Chapter Not Found</h1>
            <Link
              href={book ? `/v3/guides/${book.slug}` : "/v3/guides"}
              className="mt-5 inline-flex items-center gap-2 bg-[#0878D1] text-white text-sm font-bold px-5 py-2.5 rounded-xl"
            >
              Back to Book &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav
        breadcrumbs={[
          { label: "Health Library", href: "/v3/guides" },
          { label: book.title, href: `/v3/guides/${book.slug}` },
          { label: `Ch. ${chapterIndex + 1}` },
        ]}
      />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Top-to-Bottom 65% / 35% Split: Left (A: Chapter Header + Content) | Right (B: Author Prestige + Sidebar) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (65%): A (Chapter Header) + Chapter Narrative */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* A: Restricted Chapter Header Card */}
            <section
              style={{ background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 60%, #D9F1F3 100%)" }}
              className="border border-[#C9E2F5] rounded-[16px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)]"
            >
              <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                {deptMeta?.front && (
                  <Link href={`/v3/guides/${book.slug}`} className="shrink-0 group">
                    <img
                      src={deptMeta.front}
                      alt={`${book.title} Front Cover`}
                      className="w-24 sm:w-28 h-36 sm:h-40 object-cover rounded-xl border border-[#C9E2F5] shadow-md group-hover:scale-[1.02] transition-transform"
                    />
                  </Link>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 bg-white text-[#0878D1] border border-[#CFE4F5] text-xs font-black px-3 py-1 rounded-full">
                      <BookOpen className="w-3.5 h-3.5" /> Chapter {chapterIndex + 1} of {book.chapters.length}
                    </span>
                    <Link href={`/v3/guides/${book.slug}`} className="text-xs font-bold text-[#0878D1] hover:underline">
                      All Chapters &rarr;
                    </Link>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">
                    {chapter.title}
                  </h1>
                  <Link
                    href={`/v3/guides/${book.slug}`}
                    className="inline-block mt-2 text-sm sm:text-base font-extrabold text-[#0878D1] hover:underline"
                  >
                    Book: {book.title}
                  </Link>
                  <div className="text-xs text-[#52677D] mt-1">
                    {book.isbn ? `ISBN: ${book.isbn} • ` : ""}Published by Shyam Dash Creation
                  </div>
                </div>
              </div>
            </section>

            {/* Mayo/Healthline "At a Glance" Summary + Sticky Section Jump Bar */}
            <div className="bg-[#EDF6FF] border border-[#CFE4F5] rounded-[14px] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-[#0878D1]">
                  At a Glance • Chapter Summary
                </span>
                <span className="text-xs font-bold text-[#092B4C] bg-white px-2.5 py-0.5 rounded-full border border-[#CFE4F5]">
                  {deptMeta?.audience === "professional" ? "Clinical Reference" : deptMeta?.audience === "wellness" ? "Wellness & Mindset" : "Patient & Family Guide"}
                </span>
              </div>
              {chapter.excerpt && (
                <p className="text-sm text-[#102A43] leading-relaxed font-medium">{chapter.excerpt}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a href="#chapter-overview" className="text-xs font-bold bg-white hover:bg-sky-50 text-[#092B4C] border border-[#CFE4F5] px-3 py-1.5 rounded-lg transition">
                  Overview
                </a>
                {parsed.mythsFacts.length > 0 && (
                  <a href="#myth-fact" className="text-xs font-bold bg-white hover:bg-sky-50 text-[#092B4C] border border-[#CFE4F5] px-3 py-1.5 rounded-lg transition">
                    Myth vs. Fact
                  </a>
                )}
                {parsed.redFlags.length > 0 && (
                  <a href="#red-flags" className="text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-lg transition">
                    Emergency Red Flags
                  </a>
                )}
                {parsed.faqs.length > 0 && (
                  <a href="#chapter-faq" className="text-xs font-bold bg-white hover:bg-sky-50 text-[#092B4C] border border-[#CFE4F5] px-3 py-1.5 rounded-lg transition">
                    FAQs ({parsed.faqs.length})
                  </a>
                )}
              </div>
            </div>

            <article className="space-y-6">
            {/* Main Editorial Narrative */}
            <div id="chapter-overview" className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-8 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-6">
              {parsed.mainBlocks.map((grp, gi) => (
                <div
                  key={gi}
                  className={
                    grp.kind === "story"
                      ? "bg-[#F8FBFE] border-l-4 border-[#0878D1] rounded-r-xl p-5 space-y-3"
                      : "space-y-3"
                  }
                >
                  {grp.sectionTitle && (
                    <h2 className="text-lg sm:text-xl font-black text-[#092B4C] border-b border-[#EDF3F8] pb-2 flex items-center gap-2">
                      {grp.kind === "story" && <Sparkles className="w-4 h-4 text-[#0878D1] shrink-0" />}
                      {grp.sectionTitle}
                    </h2>
                  )}
                  {grp.items.map((item, ii) =>
                    item.type === "li" ? (
                      <div key={ii} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-[#102A43] pl-1">
                        <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0 mt-1" />
                        <span>{item.text}</span>
                      </div>
                    ) : (
                      <p key={ii} className="text-[15px] sm:text-[16px] leading-[1.72] text-[#102A43]">
                        {item.text}
                      </p>
                    )
                  )}
                </div>
              ))}
            </div>

            {/* Myth vs. Fact Cards */}
            {parsed.mythsFacts.length > 0 && (
              <section id="myth-fact" className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <h2 className="text-lg sm:text-xl font-black text-[#092B4C]">Myth vs. Fact</h2>
                <div className="space-y-3">
                  {parsed.mythsFacts.map((mf, i) => (
                    <div key={i} className="grid grid-cols-1 md:grid-cols-2 gap-3 border border-[#D6E7F3] rounded-xl p-3.5 bg-[#F8FBFE]">
                      {mf.myth && (
                        <div className="bg-[#FFF8EB] border border-amber-200 rounded-lg p-3">
                          <span className="inline-block bg-amber-200 text-amber-950 text-[10px] font-black uppercase px-2 py-0.5 rounded-full mb-1">
                            Common Myth
                          </span>
                          <p className="text-xs sm:text-sm font-semibold text-[#102A43] leading-relaxed">{mf.myth}</p>
                        </div>
                      )}
                      <div className="bg-[#EAF8F2] border border-[#B8E8D0] rounded-lg p-3">
                        <span className="inline-block bg-emerald-600 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-full mb-1">
                          Medical Fact
                        </span>
                        <p className="text-xs sm:text-sm font-semibold text-[#102A43] leading-relaxed">{mf.fact}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Red Flags Alert Card */}
            {parsed.redFlags.length > 0 && (
              <section id="red-flags" className="bg-[#FFF1F2] border-2 border-rose-200 rounded-[14px] p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-black text-rose-800 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-rose-600" /> Emergency Red Flags
                  </h2>
                  <a
                    href="tel:108"
                    className="inline-flex items-center gap-1.5 bg-rose-600 text-white text-xs font-black px-3 py-1.5 rounded-full"
                  >
                    <PhoneCall className="w-3.5 h-3.5" /> Call 108 Ambulance
                  </a>
                </div>
                <div className="space-y-2">
                  {parsed.redFlags.map((rf, i) => (
                    <p key={i} className="text-sm font-semibold text-rose-950 leading-relaxed flex items-start gap-2">
                      <span className="text-rose-600 font-black mt-0.5">&bull;</span>
                      <span>{rf}</span>
                    </p>
                  ))}
                </div>
              </section>
            )}

            {/* Formatted FAQ Cards */}
            {parsed.faqs.length > 0 && (
              <section id="chapter-faq" className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <h2 className="text-lg sm:text-xl font-black text-[#092B4C] flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-[#0878D1]" /> Frequently Asked Questions (FAQ)
                </h2>
                <div className="space-y-3">
                  {parsed.faqs.map((faq, i) => (
                    <div key={i} className="bg-[#EDF6FF] border border-[#CFE4F5] rounded-xl p-4 space-y-1.5">
                      <h3 className="font-black text-[#092B4C] text-sm sm:text-[15px] leading-snug">
                        Q{i + 1}. {faq.q}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#102A43] leading-relaxed pl-1">
                        {faq.a}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* What to Tell Your Doctor Checklist */}
            {parsed.doctorChecklist.length > 0 && (
              <section className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-[14px] p-5 sm:p-6 space-y-3">
                <h2 className="text-lg font-black text-[#092B4C] flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-[#00A99D]" /> What to Tell Your Doctor at Your Next Visit
                </h2>
                <ul className="space-y-2.5">
                  {parsed.doctorChecklist.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm font-semibold text-[#102A43] leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0 mt-1" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Prev / Next Chapter Navigation */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              {prevChapter ? (
                <Link
                  href={`/v3/guides/${book.slug}/${prevChapter.slug}`}
                  className="inline-flex items-center gap-2 bg-white hover:bg-[#EAF4FF] border border-[#D6E7F3] text-[#092B4C] text-xs sm:text-sm font-bold px-4 py-3 rounded-xl transition"
                >
                  <ArrowLeft className="w-4 h-4 text-[#0878D1]" /> Previous Chapter
                </Link>
              ) : (
                <div />
              )}
              {nextChapter && (
                <Link
                  href={`/v3/guides/${book.slug}/${nextChapter.slug}`}
                  className="inline-flex items-center justify-center gap-2 bg-[#092B4C] hover:bg-[#0878D1] text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl transition"
                >
                  Next: {nextChapter.title} <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
            </article>
          </div>

          {/* RIGHT SIDEBAR (B: Author Portrait on Top + Details Below) */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-4">
            <div className="bg-white border border-[#CDE3F3] rounded-[16px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
              {/* Top Box: Large Centered Author Portrait */}
              <div className="bg-[#F8FBFE] border border-[#DCEAF5] rounded-2xl p-4 flex justify-center">
                {deptMeta?.authorPhoto ? (
                  <img
                    src={deptMeta.authorPhoto}
                    alt={book.author}
                    className="w-44 h-56 rounded-xl object-cover object-top border border-[#CFE4F5] shadow-sm bg-white"
                  />
                ) : (
                  <img
                    src="/logo.png"
                    alt="DEHAPA Medical Editorial"
                    className="w-40 h-40 rounded-xl object-contain p-4 border border-[#CFE4F5] shadow-sm bg-white"
                  />
                )}
              </div>

              {/* Bottom Box: Full-Width Author Details & Actions */}
              <div className="text-center space-y-1.5">
                <span className="inline-block bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                  {deptMeta?.authorPhoto ? "Book Author" : "DEHAPA Editorial Board"}
                </span>
                <h2 className="font-black text-[#092B4C] text-xl leading-snug">
                  {book.author}
                </h2>
                {deptMeta?.authorRole && (
                  <p className="text-xs sm:text-sm font-semibold text-[#52677D] leading-relaxed">
                    {deptMeta.authorRole}
                  </p>
                )}
                {!deptMeta?.authorPhoto && (
                  <p className="text-xs text-[#52677D] leading-relaxed pt-1">
                    Curated with senior clinicians &amp; educators by Shyam Dash Creation and DEHAPA Medical Editorial.
                  </p>
                )}
              </div>

              <div className="space-y-2 pt-1">
                {deptMeta?.authorId && (
                  <Link
                    href={`/v3/doctors/${deptMeta.authorId}`}
                    className="inline-flex items-center justify-center w-full bg-[#092B4C] hover:bg-[#0878D1] text-white text-xs sm:text-sm font-bold py-2.5 rounded-[10px] transition"
                  >
                    View Doctor Profile &rarr;
                  </Link>
                )}
                {deptMeta?.deptHref && (
                  <Link
                    href={deptMeta.deptHref}
                    className="inline-flex items-center justify-center w-full bg-[#EAF4FF] hover:bg-sky-100 text-[#0878D1] border border-[#CFE4F5] text-xs font-bold py-2.5 rounded-[10px] transition"
                  >
                    Browse {deptMeta.deptLabel} &rarr;
                  </Link>
                )}
                {!deptMeta?.authorPhoto && (
                  <Link
                    href="/v3/providers"
                    className="block text-center text-[11px] font-bold text-[#0878D1] hover:underline pt-1"
                  >
                    Senior Specialist? Co-Author This Edition &rarr;
                  </Link>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-3">
              <h3 className="text-sm font-black text-[#092B4C]">Order Official Paperback</h3>
              <p className="text-xs text-[#52677D]">
                <strong>{book.title}</strong>
                {book.isbn ? ` • ISBN ${book.isbn}` : ""}
                {book.mrp ? ` • ${book.mrp}` : ""}
              </p>
              <Link
                href={`/contact?book=${encodeURIComponent(book.title)}`}
                className="inline-flex items-center justify-center w-full bg-white hover:bg-amber-50 text-[#092B4C] border border-amber-400 text-xs font-bold py-2.5 rounded-[10px] transition"
              >
                Order Printed Book &rarr;
              </Link>
            </div>

            {/* Jump to Any Chapter */}
            <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#092B4C]">Chapters in This Book ({book.chapters.length})</h3>
                <Link href={`/v3/guides/${book.slug}`} className="text-xs font-bold text-[#0878D1] hover:underline">
                  Overview &rarr;
                </Link>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                {book.chapters.map((ch: any, idx: number) => {
                  const isCurrent = ch.slug === chapter.slug;
                  return (
                    <Link
                      key={ch.slug}
                      href={`/v3/guides/${book.slug}/${ch.slug}`}
                      className={`block px-3 py-2 rounded-lg text-xs font-semibold transition ${
                        isCurrent
                          ? "bg-[#0878D1] text-white font-bold"
                          : "bg-[#F8FBFE] hover:bg-[#EAF4FF] text-[#092B4C]"
                      }`}
                    >
                      {idx + 1}. {ch.title.replace(/^Chapter\s+\d+:\s*/i, "")}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* All DEHAPA Books in Library (Large A | B Cards + Collapsible AdSense Slots) */}
            <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#092B4C]">DEHAPA Medical Books</h3>
                <Link href="/v3/guides" className="text-xs font-bold text-[#0878D1] hover:underline">
                  All Books &rarr;
                </Link>
              </div>
              <div className="space-y-3.5">
                {V3_TIER1_BOOKS.filter((b) => b.slug !== book.slug && !HIDDEN_BOOK_SLUGS.has(b.slug)).map((ob, idx) => (
                  <React.Fragment key={ob.slug}>
                    <div className="bg-[#F8FBFE] hover:bg-[#EAF4FF]/60 border border-[#D6E7F3] hover:border-[#0878D1] rounded-xl p-3.5 flex gap-3.5 items-stretch transition">
                      {/* A: Large Book Front Cover */}
                      <Link href={ob.href} className="shrink-0 self-start">
                        <img
                          src={ob.front}
                          alt={ob.title}
                          className="w-28 h-40 object-cover rounded-lg border border-[#DCE7F0] shadow-md"
                        />
                      </Link>
                      {/* B: Book Information */}
                      <div className="min-w-0 flex-1 flex flex-col justify-between">
                        <div>
                          <Link
                            href={ob.href}
                            className="font-black text-[#092B4C] hover:text-[#0878D1] text-sm leading-snug block"
                          >
                            {ob.title}
                          </Link>
                          <div className="text-xs font-extrabold text-[#0878D1] mt-1">
                            By {ob.author}
                          </div>
                          <p className="text-[11px] text-[#52677D] mt-1 line-clamp-2 leading-snug">
                            {ob.subtitle}
                          </p>
                          <div className="text-[11px] text-[#52677D] mt-1.5 font-semibold">
                            {ob.chaptersCount} Chapters &bull; {ob.mrp}
                          </div>
                        </div>
                        <div className="mt-2.5 flex gap-2">
                          <Link
                            href={ob.href}
                            className="flex-1 text-center bg-[#092B4C] hover:bg-[#0878D1] text-white text-[11px] font-bold py-1.5 px-2.5 rounded-lg transition"
                          >
                            {ob.hasOnlineReader ? "Read Free →" : "Inquire →"}
                          </Link>
                          <Link
                            href={`/contact?book=${encodeURIComponent(ob.title)}`}
                            className="bg-white hover:bg-amber-50 text-[#092B4C] border border-amber-400 text-[11px] font-bold py-1.5 px-2.5 rounded-lg transition"
                          >
                            Order
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* Collapsible Ad / AdSense Slot between Book Cards */}
                    {idx === 1 && (
                      <CollapsibleAdSlot slotId={process.env.NEXT_PUBLIC_ADSENSE_CHAPTER_SLOT_1} />
                    )}
                    {idx === 3 && (
                      <CollapsibleAdSlot slotId={process.env.NEXT_PUBLIC_ADSENSE_CHAPTER_SLOT_2} />
                    )}
                    {idx === 5 && (
                      <CollapsibleAdSlot slotId={process.env.NEXT_PUBLIC_ADSENSE_CHAPTER_SLOT_3} />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <V3MobileBottomNav active="home" />
    </div>
  );
}
