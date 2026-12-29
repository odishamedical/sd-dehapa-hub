"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Search,
  Stethoscope,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  FileText,
  Sparkles,
} from "lucide-react";
import guidesCatalog from "@/data/guides_catalog.json";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";

const BOOK_META: Record<
  string,
  {
    tag: string;
    front: string;
    back: string;
    deptHref: string;
    deptLabel: string;
    authorId?: string;
  }
> = {
  "pregnancy-and-motherhood": {
    tag: "Maternity & Obstetrics",
    front: "/kishori/Pregnancy_and_Motherhood_Front_Cover_300DPI_420.jpg",
    back: "/kishori/Pregnancy_and_Motherhood_Back_Cover_300DPI_420.jpg",
    deptHref: "/v3/departments/obstetrics-gynaecology",
    deptLabel: "Obs & Gynae Specialists",
    authorId: "dr-pyarilal-tripathy",
  },
  "the-complete-fertility-guide": {
    tag: "Fertility & Reproductive",
    front: "/kishori/The_Complete_Fertility_Guide_Front_Cover_300DPI_420.jpg",
    back: "/kishori/The_Complete_Fertility_Guide_Back_Cover_300DPI_420.jpg",
    deptHref: "/v3/departments/ivf-fertility",
    deptLabel: "IVF & Fertility Specialists",
    authorId: "dr-pyarilal-tripathy",
  },
  "beyond-the-leaf": {
    tag: "Botanical & Wellness",
    front: "/v3/books/beyond_leaf_front.jpg",
    back: "/v3/books/beyond_leaf_back.jpg",
    deptHref: "/v3/departments/community-medicine",
    deptLabel: "Preventive Health",
  },
};

export default function V3GuideBookOverviewPage({
  params,
}: {
  params: Promise<{ book: string }>;
}) {
  const { book: bookSlug } = React.use(params);
  const [chapterQuery, setChapterQuery] = useState("");
  const [showBackCover, setShowBackCover] = useState(false);

  const book = useMemo(
    () => (guidesCatalog as any[]).find((b) => b.slug === bookSlug),
    [bookSlug]
  );
  const meta = BOOK_META[bookSlug];

  const chapters = useMemo(() => {
    if (!book?.chapters) return [];
    const q = chapterQuery.trim().toLowerCase();
    if (!q) return book.chapters;
    return book.chapters.filter(
      (c: any) =>
        (c.title || "").toLowerCase().includes(q) ||
        (c.excerpt || "").toLowerCase().includes(q)
    );
  }, [book, chapterQuery]);

  if (!book) {
    return (
      <div className="min-h-screen bg-[#F3F8FC]">
        <V3SubNav
          breadcrumbs={[
            { label: "Health Library", href: "/v3/guides" },
            { label: "Not Found" },
          ]}
        />
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-[#D6E7F3] rounded-2xl p-8 shadow-sm">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h1 className="text-xl font-black text-[#092B4C]">Book Not Found</h1>
            <p className="text-sm text-[#52677D] mt-2">
              Explore all official ISBN Medical Books and free health guides in the DEHAPA Health Library.
            </p>
            <Link
              href="/v3/guides"
              className="mt-5 inline-flex items-center gap-2 bg-[#0878D1] text-white text-sm font-bold px-5 py-2.5 rounded-xl"
            >
              Back to Health Library &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const firstChapterSlug = book.chapters?.[0]?.slug || "";
  const coverSrc = showBackCover ? meta?.back : meta?.front;

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav
        breadcrumbs={[
          { label: "Health Library", href: "/v3/guides" },
          { label: book.title },
        ]}
      />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 1. Soft-Gradient Book Header */}
        <section
          style={{ background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 55%, #D9F1F3 100%)" }}
          className="border border-[#C9E2F5] rounded-[16px] p-5 sm:p-7 shadow-[0_4px_14px_rgba(9,43,76,0.07)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row gap-6 items-start min-w-0 w-full">
              <div className="shrink-0 flex flex-col items-center gap-2 mx-auto sm:mx-0">
                {coverSrc ? (
                  <img
                    src={coverSrc}
                    alt={`${book.title} Cover`}
                    className="w-40 sm:w-44 h-56 sm:h-64 object-cover rounded-xl border border-[#C9E2F5] shadow-lg bg-white"
                  />
                ) : (
                  <div className="w-40 sm:w-44 h-56 sm:h-64 rounded-xl bg-[#092B4C] text-white flex items-center justify-center p-4 text-center font-black">
                    {book.title}
                  </div>
                )}
                {meta?.back && (
                  <button
                    type="button"
                    onClick={() => setShowBackCover((p) => !p)}
                    className="text-[11px] font-bold text-[#0878D1] hover:underline cursor-pointer"
                  >
                    {showBackCover ? "Show Front Cover" : "Preview Back Cover"}
                  </button>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-flex items-center gap-1 bg-teal-50 text-[#00A99D] border border-teal-200 text-xs font-black uppercase px-3 py-1 rounded-full">
                    <BookOpen className="w-3.5 h-3.5" /> {meta?.tag || "DEHAPA Health Guide"}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white text-[#092B4C] border border-[#CFE4F5] text-xs font-bold px-3 py-1 rounded-full">
                    ISBN: {book.isbn}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-black text-[#092B4C] leading-tight">
                  {book.title}
                </h1>
                {book.subtitle && (
                  <p className="text-sm sm:text-base text-[#52677D] mt-2 leading-relaxed">
                    {book.subtitle}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {meta?.authorId ? (
                    <Link
                      href={`/v3/doctors/${meta.authorId}`}
                      className="text-sm sm:text-base font-extrabold text-[#0878D1] hover:underline"
                    >
                      By {book.author} &rarr;
                    </Link>
                  ) : (
                    <span className="text-sm sm:text-base font-extrabold text-[#0878D1]">
                      By {book.author}
                    </span>
                  )}
                  <span className="text-xs font-bold text-[#52677D]">
                    &bull; Published by Shyam Dash Creation &bull; MRP <strong className="text-[#092B4C]">{book.mrp}</strong>
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 bg-[#EDF6FF] border border-[#CFE4F5] text-[#092B4C] px-3 py-1.5 rounded-xl">
                    <FileText className="w-4 h-4 text-[#0878D1]" /> {book.chapters?.length || 0} Free Chapters
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-[#EAF8F5] border border-[#BCE8DF] text-[#087A56] px-3 py-1.5 rounded-xl">
                    <CheckCircle2 className="w-4 h-4" /> Myth vs. Fact &amp; FAQs Included
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-[#EEF3FF] border border-[#D4DFFC] text-[#092B4C] px-3 py-1.5 rounded-xl">
                    <ShieldCheck className="w-4 h-4 text-[#0878D1]" /> Indian Clinical &amp; Scheme Guides
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 w-full lg:w-72 shrink-0">
              {firstChapterSlug && (
                <Link
                  href={`/v3/guides/${book.slug}/${firstChapterSlug}`}
                  className="inline-flex items-center justify-center gap-2 bg-[#092B4C] hover:bg-[#0878D1] text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition"
                >
                  <BookOpen className="w-4 h-4" /> Start Reading Chapter 1 &rarr;
                </Link>
              )}
              <Link
                href={`/contact?book=${encodeURIComponent(book.title)}`}
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-amber-50 text-[#092B4C] border border-amber-400 font-bold text-sm px-5 py-3 rounded-[10px] shadow-xs transition"
              >
                Order Printed Paperback
              </Link>
              {meta?.deptHref && (
                <Link
                  href={meta.deptHref}
                  className="inline-flex items-center justify-center gap-2 bg-[#EAF4FF] hover:bg-sky-100 text-[#0878D1] border border-[#CFE4F5] font-bold text-xs px-4 py-2.5 rounded-[10px] transition"
                >
                  <Stethoscope className="w-4 h-4" /> {meta.deptLabel}
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* 2. 65% / 35% Split: Chapter Directory + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-[#092B4C]">
                  Table of Contents ({chapters.length} Chapters)
                </h2>
                <p className="text-xs text-[#52677D] mt-0.5">
                  Click any chapter to read free with structured headings, Myth vs. Fact, Red Flags &amp; FAQs.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={chapterQuery}
                  onChange={(e) => setChapterQuery(e.target.value)}
                  placeholder="Search chapters or topic..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#D6E7F3] rounded-xl focus:outline-none focus:border-[#0878D1]"
                />
              </div>
            </div>

            <div className="space-y-3">
              {chapters.map((ch: any, idx: number) => (
                <Link
                  key={ch.slug}
                  href={`/v3/guides/${book.slug}/${ch.slug}`}
                  className="block bg-[#F8FBFE] hover:bg-[#EAF4FF] border border-[#D6E7F3] hover:border-[#0878D1] rounded-xl p-4 transition group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-block bg-white border border-[#CFE4F5] text-[#0878D1] text-[10px] font-black px-2 py-0.5 rounded-full mb-1">
                        CHAPTER {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h3 className="font-black text-[#092B4C] group-hover:text-[#0878D1] text-sm sm:text-base leading-snug">
                        {ch.title}
                      </h3>
                      {ch.excerpt && (
                        <p className="text-xs text-[#52677D] mt-1 line-clamp-2 leading-relaxed">
                          {ch.excerpt}
                        </p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 bg-[#092B4C] group-hover:bg-[#0878D1] text-white text-xs font-bold px-3 py-2 rounded-lg shrink-0 transition">
                      Read <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-4">
            <div className="bg-white border border-[#CDE3F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-3">
              <h3 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0878D1]" /> About the Author
              </h3>
              <div className="text-sm font-extrabold text-[#0878D1]">{book.author}</div>
              <p className="text-xs text-[#52677D] leading-relaxed">
                Senior specialist &amp; medical educator sharing practical, patient-friendly Indian clinical guidance through the DEHAPA Medical Book Series.
              </p>
              {meta?.authorId && (
                <Link
                  href={`/v3/doctors/${meta.authorId}`}
                  className="inline-flex items-center justify-center w-full bg-[#0878D1] hover:bg-sky-700 text-white text-xs font-bold py-2.5 rounded-[10px] transition"
                >
                  View Doctor Profile &rarr;
                </Link>
              )}
            </div>

            {meta?.deptHref && (
              <div className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-[14px] p-5 space-y-2.5">
                <div className="font-black text-[#092B4C] text-sm flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 text-[#00A99D]" /> Consult a Specialist
                </div>
                <p className="text-xs text-[#102A43] leading-relaxed">
                  Looking for an in-person OPD consultation? Browse verified doctors in this specialty across Odisha.
                </p>
                <Link
                  href={meta.deptHref}
                  className="inline-flex items-center justify-center w-full bg-[#092B4C] hover:bg-[#0878D1] text-white text-xs font-bold py-2.5 rounded-[10px] transition"
                >
                  Find {meta.deptLabel} &rarr;
                </Link>
              </div>
            )}

            <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#092B4C]">More Books in Health Library</h3>
                <Link href="/v3/guides" className="text-xs font-bold text-[#0878D1] hover:underline">
                  View All &rarr;
                </Link>
              </div>
              <div className="space-y-3">
                {(guidesCatalog as any[])
                  .filter((b) => b.slug !== book.slug)
                  .map((ob) => {
                    const obMeta = BOOK_META[ob.slug];
                    return (
                      <Link
                        key={ob.slug}
                        href={`/v3/guides/${ob.slug}`}
                        className="bg-[#F8FBFE] hover:bg-[#EAF4FF] border border-[#D6E7F3] hover:border-[#0878D1] rounded-xl p-3 flex gap-3.5 items-start transition group"
                      >
                        {obMeta?.front ? (
                          <img
                            src={obMeta.front}
                            alt={ob.title}
                            className="w-20 h-28 object-cover rounded-lg border border-[#DCE7F0] shadow-sm shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-28 rounded-lg bg-[#092B4C] text-white text-[10px] font-black p-2 flex items-center justify-center text-center shrink-0">
                            {ob.title}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-black text-[#092B4C] group-hover:text-[#0878D1] text-sm leading-snug">
                            {ob.title}
                          </div>
                          <div className="text-xs font-extrabold text-[#0878D1] mt-1">
                            By {ob.author}
                          </div>
                          {ob.subtitle && (
                            <p className="text-[11px] text-[#52677D] mt-1 line-clamp-2 leading-snug">
                              {ob.subtitle}
                            </p>
                          )}
                          <div className="text-[11px] text-[#52677D] mt-1.5 font-semibold">
                            {ob.chapters?.length || 0} Chapters &bull; ISBN {ob.isbn}
                          </div>
                          <span className="inline-block text-xs font-bold text-[#092B4C] group-hover:text-[#0878D1] mt-1.5">
                            Read Book &rarr;
                          </span>
                        </div>
                      </Link>
                    );
                  })}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <V3MobileBottomNav active="home" />
    </div>
  );
}
