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
import { ALL_V3_BOOKS, V3_TIER1_BOOKS } from "@/data/v3Books";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { CollapsibleAdSlot } from "@/components/v3/CollapsibleAdSlot";

export default function BookOverviewClient({
  bookSlug,
  book,
}: {
  bookSlug: string;
  book: any;
}) {
  const [chapterQuery, setChapterQuery] = useState("");
  const [showBackCover, setShowBackCover] = useState(false);
  const meta = useMemo(
    () => ALL_V3_BOOKS.find((b) => b.slug === bookSlug),
    [bookSlug]
  );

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

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Top-to-Bottom 65% / 35% Split matching Chapter Reader Strategy */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (65%): Restricted Book Header + Table of Contents */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            <section
              style={{ background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 55%, #D9F1F3 100%)" }}
              className="border border-[#C9E2F5] rounded-[16px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)]"
            >
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="shrink-0 flex flex-col items-center gap-2 mx-auto sm:mx-0">
                  {coverSrc ? (
                    <img
                      src={coverSrc}
                      alt={`${book.title} Cover`}
                      className="w-36 sm:w-40 h-52 sm:h-56 object-cover rounded-xl border border-[#C9E2F5] shadow-lg bg-white"
                    />
                  ) : (
                    <div className="w-36 sm:w-40 h-52 sm:h-56 rounded-xl bg-[#092B4C] text-white flex items-center justify-center p-4 text-center font-black">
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
                    {book.isbn && (
                      <span className="inline-flex items-center gap-1 bg-white text-[#092B4C] border border-[#CFE4F5] text-xs font-bold px-3 py-1 rounded-full">
                        ISBN: {book.isbn}
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">
                    {book.title}
                  </h1>
                  {book.subtitle && (
                    <p className="text-sm text-[#52677D] mt-2 leading-relaxed">
                      {book.subtitle}
                    </p>
                  )}

                  <div className="mt-2.5 text-xs font-bold text-[#52677D]">
                    Published by Shyam Dash Creation{book.mrp ? <> &bull; MRP <strong className="text-[#092B4C]">{book.mrp}</strong></> : null}
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 bg-[#EDF6FF] border border-[#CFE4F5] text-[#092B4C] px-3 py-1 rounded-xl">
                      <FileText className="w-3.5 h-3.5 text-[#0878D1]" /> {book.chapters?.length || 0} Free Chapters
                    </span>
                    <span className="inline-flex items-center gap-1.5 bg-[#EAF8F5] border border-[#BCE8DF] text-[#087A56] px-3 py-1 rounded-xl">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Myth vs. Fact &amp; FAQs
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {firstChapterSlug && (
                      <Link
                        href={`/v3/guides/${book.slug}/${firstChapterSlug}`}
                        className="inline-flex items-center justify-center gap-2 bg-[#092B4C] hover:bg-[#0878D1] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-[10px] shadow-sm transition"
                      >
                        <BookOpen className="w-4 h-4" /> Start Reading Chapter 1 &rarr;
                      </Link>
                    )}
                    <Link
                      href={`/contact?book=${encodeURIComponent(book.title)}`}
                      className="inline-flex items-center justify-center gap-2 bg-white hover:bg-amber-50 text-[#092B4C] border border-amber-400 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-[10px] shadow-xs transition"
                    >
                      Order Paperback
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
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
          </div>

          {/* RIGHT SIDEBAR (35%): Top-Portrait Author Prestige Card + All Books */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-4">
            <div className="bg-white border border-[#CDE3F3] rounded-[16px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
              <div className="bg-[#F8FBFE] border border-[#DCEAF5] rounded-2xl p-4 flex justify-center">
                {meta?.authorPhoto ? (
                  <img
                    src={meta.authorPhoto}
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

              <div className="text-center space-y-1.5">
                <span className="inline-block bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                  {meta?.authorPhoto ? "Book Author" : "DEHAPA Editorial Board"}
                </span>
                <h2 className="font-black text-[#092B4C] text-xl leading-snug">
                  {book.author}
                </h2>
                {meta?.authorRole && (
                  <p className="text-xs sm:text-sm font-semibold text-[#52677D] leading-relaxed">
                    {meta.authorRole}
                  </p>
                )}
                {!meta?.authorPhoto && (
                  <p className="text-xs text-[#52677D] leading-relaxed pt-1">
                    Curated with senior clinicians &amp; educators by Shyam Dash Creation and DEHAPA Medical Editorial.
                  </p>
                )}
              </div>

              <div className="space-y-2 pt-1">
                {meta?.authorId && (
                  <Link
                    href={`/v3/doctors/${meta.authorId}`}
                    className="inline-flex items-center justify-center w-full bg-[#092B4C] hover:bg-[#0878D1] text-white text-xs sm:text-sm font-bold py-2.5 rounded-[10px] transition"
                  >
                    View Doctor Profile &rarr;
                  </Link>
                )}
                {meta?.deptHref && (
                  <Link
                    href={meta.deptHref}
                    className="inline-flex items-center justify-center w-full bg-[#EAF4FF] hover:bg-sky-100 text-[#0878D1] border border-[#CFE4F5] text-xs font-bold py-2.5 rounded-[10px] transition"
                  >
                    Browse {meta.deptLabel} &rarr;
                  </Link>
                )}
                {!meta?.authorPhoto && (
                  <Link
                    href="/v3/providers"
                    className="block text-center text-[11px] font-bold text-[#0878D1] hover:underline pt-1"
                  >
                    Senior Specialist? Co-Author This Edition &rarr;
                  </Link>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#092B4C]">DEHAPA Medical Books</h3>
                <Link href="/v3/guides" className="text-xs font-bold text-[#0878D1] hover:underline">
                  All Books &rarr;
                </Link>
              </div>
              <div className="space-y-3.5">
                {V3_TIER1_BOOKS.filter((b) => b.slug !== book.slug).map((ob, idx) => (
                  <React.Fragment key={ob.slug}>
                    <div className="bg-[#F8FBFE] hover:bg-[#EAF4FF]/60 border border-[#D6E7F3] hover:border-[#0878D1] rounded-xl p-3.5 flex gap-3.5 items-stretch transition">
                      <Link href={ob.href} className="shrink-0 self-start">
                        <img
                          src={ob.front}
                          alt={ob.title}
                          className="w-28 h-40 object-cover rounded-lg border border-[#DCE7F0] shadow-md"
                        />
                      </Link>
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

                    {idx === 1 && (
                      <CollapsibleAdSlot slotId={process.env.NEXT_PUBLIC_ADSENSE_BOOK_SLOT_1} />
                    )}
                    {idx === 3 && (
                      <CollapsibleAdSlot slotId={process.env.NEXT_PUBLIC_ADSENSE_BOOK_SLOT_2} />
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
