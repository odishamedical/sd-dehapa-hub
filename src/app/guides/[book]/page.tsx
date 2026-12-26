import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { BookOpen, ArrowRight, Stethoscope } from "lucide-react";
import guidesCatalog from "@/data/guides_catalog.json";

export async function generateMetadata({ params }: { params: Promise<{ book: string }> }): Promise<Metadata> {
  const { book } = await params;
  const b = guidesCatalog.find((x) => x.slug === book);
  if (!b) return { title: "Book Not Found | DehaPa.com" };
  return {
    title: `${b.title} by ${b.author} — All Chapters | DehaPa.com`,
    description: `${b.subtitle} (ISBN ${b.isbn}). Read all ${b.chapters.length} chapters online on DehaPa.com.`,
  };
}

export default async function BookOverviewPage({ params }: { params: Promise<{ book: string }> }) {
  const { book } = await params;
  const b = guidesCatalog.find((x) => x.slug === book);
  if (!b) notFound();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4 md:px-8 max-w-5xl mx-auto">
      <div className="mb-4 text-xs font-bold text-[#0f766e]">
        <Link href="/guides" className="hover:underline">&larr; All DehaPa Health Books</Link>
      </div>

      <div className="bg-[#0a2540] text-white border-2 border-[#d4af37] rounded-2xl p-6 md:p-8 mb-8">
        <span className="inline-block bg-[#0f766e] text-white text-xs font-bold px-3 py-1 rounded-full mb-2">
          OFFICIAL ISBN: {b.isbn} &bull; MRP {b.mrp}
        </span>
        <h1 className="text-2xl md:text-3xl font-black text-white">{b.title}</h1>
        <p className="text-slate-200 text-sm mt-1">{b.subtitle}</p>
        <div className="flex flex-wrap gap-3 mt-5">
          <Link
            href={`/doctor/${b.authorSlug}`}
            className="inline-flex items-center gap-2 bg-[#f6df8d] text-[#0a2540] font-bold text-xs px-4 py-2.5 rounded-xl"
          >
            <Stethoscope className="w-4 h-4" /> Consult Author: {b.author}
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 bg-[#0f766e] text-white font-bold text-xs px-4 py-2.5 rounded-xl"
          >
            Order Full Print Book ({b.mrp}) &rarr;
          </Link>
        </div>
      </div>

      <h2 className="text-xl font-black text-[#0a2540] mb-4 flex items-center gap-2">
        <BookOpen className="w-5 h-5 text-[#0f766e]" /> All Chapters ({b.chapters.length})
      </h2>
      <div className="space-y-3">
        {b.chapters.map((ch, idx) => (
          <Link
            key={ch.slug}
            href={`/guides/${b.slug}/${ch.slug}`}
            className="block bg-white border border-slate-200 hover:border-[#0f766e] rounded-xl p-4 shadow-sm transition"
          >
            <div className="flex justify-between items-center gap-3">
              <div>
                <div className="font-bold text-slate-900 text-base">
                  {idx + 1}. {ch.title}
                </div>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{ch.excerpt}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0f766e] flex-shrink-0" />
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
