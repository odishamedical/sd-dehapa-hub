import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { BookOpen, ArrowRight, Stethoscope } from "lucide-react";
import guidesCatalog from "@/data/guides_catalog.json";

export const metadata: Metadata = {
  title: "DehaPa Medical & Health Books — Read Chapters Online | DehaPa.com",
  description:
    "Read verified Indian patient health guides on Pregnancy, Motherhood, IVF & Fertility authored by specialist doctors and published by Shyam Dash Creation.",
};

export default function GuidesIndexPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4 md:px-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <span className="inline-block bg-[#0a2540] text-[#f6df8d] text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2">
          DEHAPA MEDICAL BOOK SERIES &bull; SHYAM DASH CREATION
        </span>
        <h1 className="text-3xl font-black text-[#0a2540]">Patient Health Guides &amp; Books</h1>
        <p className="text-sm text-slate-700 mt-1">
          Read chapter-by-chapter medical guidance authored by specialist doctors—connect directly with the author or order the full ISBN print edition.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {guidesCatalog.map((b) => (
          <div
            key={b.slug}
            className="bg-white border border-slate-200 border-t-4 border-t-[#0f766e] rounded-2xl p-6 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold text-[#0f766e] bg-teal-50 px-2.5 py-0.5 rounded-full">
                  {b.chapters.length} Chapters
                </span>
                <span className="text-xs font-bold bg-[#0a2540] text-[#f6df8d] px-2.5 py-0.5 rounded-full">
                  MRP {b.mrp}
                </span>
              </div>
              <h2 className="text-xl font-black text-slate-900">{b.title}</h2>
              <p className="text-xs font-semibold text-[#0f766e] mt-1 flex items-center gap-1">
                <Stethoscope className="w-3.5 h-3.5" /> {b.author}
              </p>
              <p className="text-xs text-slate-600 mt-1">ISBN: {b.isbn}</p>
              <p className="text-sm text-slate-700 mt-3">{b.subtitle}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100 flex justify-between items-center">
              <Link
                href={`/guides/${b.slug}`}
                className="inline-flex items-center gap-1.5 bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
              >
                <BookOpen className="w-3.5 h-3.5" /> Read Chapters <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href={`/doctor/${b.authorSlug}`} className="text-xs font-bold text-[#0a2540] hover:underline">
                Consult Author &rarr;
              </Link>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
