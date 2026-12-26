import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { Stethoscope, BookOpen, ArrowLeft, ArrowRight } from "lucide-react";
import guidesCatalog from "@/data/guides_catalog.json";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ book: string; chapter: string }>;
}): Promise<Metadata> {
  const { book, chapter } = await params;
  const b = guidesCatalog.find((x) => x.slug === book);
  const ch = b?.chapters.find((c) => c.slug === chapter);
  if (!b || !ch) return { title: "Chapter Not Found | DehaPa.com" };
  return {
    title: `${ch.title} — ${b.title} | DehaPa.com`,
    description: ch.excerpt,
  };
}

export default async function BookChapterPage({
  params,
}: {
  params: Promise<{ book: string; chapter: string }>;
}) {
  const { book, chapter } = await params;
  const b = guidesCatalog.find((x) => x.slug === book);
  const chIdx = b ? b.chapters.findIndex((c) => c.slug === chapter) : -1;
  if (!b || chIdx === -1) notFound();

  const ch = b.chapters[chIdx];
  const prevCh = chIdx > 0 ? b.chapters[chIdx - 1] : null;
  const nextCh = chIdx < b.chapters.length - 1 ? b.chapters[chIdx + 1] : null;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 md:px-8 max-w-4xl mx-auto">
      <div className="mb-4 text-xs font-bold text-[#0f766e] flex flex-wrap gap-2">
        <Link href="/guides" className="hover:underline">Health Books</Link>
        <span>/</span>
        <Link href={`/guides/${b.slug}`} className="hover:underline">{b.title}</Link>
      </div>

      {/* Author Banner */}
      <div className="bg-[#0a2540] text-white rounded-2xl p-4 md:p-5 mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b-4 border-[#d4af37]">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#f6df8d]">
            {b.title} &bull; ISBN {b.isbn}
          </div>
          <div className="text-sm font-bold text-white mt-0.5">Written by {b.author}</div>
        </div>
        <Link
          href={`/doctor/${b.authorSlug}`}
          className="inline-flex items-center gap-1.5 bg-[#0f766e] hover:bg-teal-600 text-white text-xs font-bold px-4 py-2 rounded-xl whitespace-nowrap"
        >
          <Stethoscope className="w-3.5 h-3.5" /> Consult {b.author} &rarr;
        </Link>
      </div>

      {/* Chapter Content */}
      <article className="bg-white border border-slate-200 rounded-2xl p-6 md:p-10 shadow-sm space-y-4">
        <h1 className="text-2xl md:text-3xl font-black text-[#0a2540] border-b-2 border-[#0f766e] pb-3">
          {ch.title}
        </h1>

        {ch.blocks.map((blk, idx) => {
          if (blk.type === "h") {
            return (
              <h2 key={idx} className="text-lg font-black text-[#0a2540] pt-3">
                {blk.text}
              </h2>
            );
          }
          if (blk.type === "li") {
            return (
              <div key={idx} className="flex gap-2 text-sm text-slate-800 pl-2">
                <span className="text-[#0f766e] font-bold">&bull;</span>
                <span>{blk.text}</span>
              </div>
            );
          }
          return (
            <p key={idx} className="text-base leading-relaxed text-slate-800">
              {blk.text}
            </p>
          );
        })}

        {/* In-Article AdSense / Book CTA */}
        <div className="my-6 bg-amber-50 border-2 border-dashed border-amber-400 rounded-xl p-4 text-center text-xs font-bold text-amber-900">
          GOOGLE ADSENSE / HEALTHCARE PARTNER SLOT (IN-ARTICLE)
        </div>
      </article>

      {/* Full Book Order CTA */}
      <div className="bg-[#0a2540] text-white border-2 border-[#d4af37] rounded-2xl p-5 mt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <div className="text-xs font-bold text-[#f6df8d] uppercase">Read the Complete {b.chapters.length}-Chapter Edition</div>
          <div className="text-base font-black text-white">{b.title} (MRP {b.mrp} &bull; Shyam Dash Creation)</div>
        </div>
        <Link
          href="/contact"
          className="inline-flex items-center gap-1.5 bg-[#f6df8d] text-[#0a2540] text-xs font-black px-4 py-2.5 rounded-xl whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4" /> Order Full Book &rarr;
        </Link>
      </div>

      {/* Prev / Next Navigation */}
      <div className="flex justify-between items-center mt-6 gap-4 text-xs font-bold">
        {prevCh ? (
          <Link href={`/guides/${b.slug}/${prevCh.slug}`} className="inline-flex items-center gap-1 text-[#0a2540] hover:underline">
            <ArrowLeft className="w-4 h-4" /> {prevCh.title}
          </Link>
        ) : <span />}
        {nextCh ? (
          <Link href={`/guides/${b.slug}/${nextCh.slug}`} className="inline-flex items-center gap-1 text-[#0f766e] hover:underline text-right">
            {nextCh.title} <ArrowRight className="w-4 h-4" />
          </Link>
        ) : <span />}
      </div>
    </main>
  );
}
