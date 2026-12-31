"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Building2, Video, MessageSquare, FileText, ArrowRight, HeartPulse } from "lucide-react";

const SYMPTOMS = [
  { label: "Fever, Sugar & BP", sub: "General Medicine", icon: "🌡️", q: "General Medicine" },
  { label: "Pregnancy & Baby", sub: "Maa & Shishu / IVF", icon: "🤰", q: "Gynaecology" },
  { label: "Heart & Chest Pain", sub: "Cardiology", icon: "❤️", q: "Cardiology" },
  { label: "Bone & Joint Pain", sub: "Orthopaedics", icon: "🦴", q: "Orthopaedics" },
  { label: "Brain, Nerve & Stroke", sub: "Neurology", icon: "🧠", q: "Neurology" },
  { label: "Eye, Ear & Skin", sub: "ENT / Eye / Skin", icon: "👁️", q: "Dermatology" },
];

const FEATURED_BOOKS = [
  {
    title: "Pregnancy and Motherhood",
    author: "Dr. Pyarilal Tripathy",
    isbn: "978-81-186300-3-6",
    pages: "256 Pages",
    mrp: "₹700/-",
    tag: "Maternity Guide",
    href: "/kishori-global",
  },
  {
    title: "The Complete Fertility Guide",
    author: "Dr. Pyarilal Tripathy",
    isbn: "978-81-186300-2-9",
    pages: "211 Pages",
    mrp: "₹700/-",
    tag: "IVF & Fertility",
    href: "/kishori-global",
  },
  {
    title: "The Complete Life Gita",
    author: "Dr. Kshanaprabha Nanda",
    isbn: "978-81-186300-1-2",
    pages: "217 Pages • 700 Shlokas",
    mrp: "₹700/-",
    tag: "Mindset & Healing",
    href: "/contact",
  },
  // Temporarily hidden pending author's subject & content edits:
  // {
  //   title: "Beyond the Leaf",
  //   author: "Dr. Anirudha Kumar Khillar",
  //   isbn: "978-81-186300-0-5",
  //   pages: "210 Pages",
  //   mrp: "₹700/-",
  //   tag: "Botany & Careers",
  //   href: "/contact",
  // },
];

export default function VillageHomeSections() {
  return (
    <div className="relative z-10 w-full max-w-7xl mx-auto px-4 md:px-8 space-y-10 mt-4">
      {/* 1. Always-On Doctor + Free DehaPa Helpdesk Strip */}
      <section className="bg-[#0a2540] text-white border-2 border-[#d4af37] rounded-2xl p-5 md:p-6 shadow-md flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <img src="/logo.png" alt="DehaPa.com" className="w-12 h-12 bg-white p-1 rounded-lg border border-[#f6df8d] object-contain flex-shrink-0" />
          <div>
            <div className="inline-flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-bold px-2.5 py-0.5 rounded-full mb-1">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" /> DOCTORS ONLINE NOW &bull; NO PHONE NUMBER NEEDED
            </div>
            <h2 className="text-lg md:text-xl font-black text-white">DehaPa.com &mdash; &ldquo;Your Health, Our Mission&rdquo;</h2>
            <p className="text-xs md:text-sm text-slate-200">
              Consult verified doctors via paid Video/Chat, or ask DehaPa Helpdesk free of cost.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 w-full md:w-auto justify-center">
          <Link
            href="/search/doctors"
            className="inline-flex items-center gap-2 bg-[#0f766e] hover:bg-teal-600 text-white font-bold text-sm px-5 py-3 rounded-xl transition"
          >
            <Video className="w-4 h-4" /> Talk to Online Doctor
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 bg-[#f6df8d] hover:bg-amber-300 text-[#0a2540] font-bold text-sm px-5 py-3 rounded-xl transition"
          >
            <MessageSquare className="w-4 h-4" /> Free Inquiry to DehaPa
          </Link>
        </div>
      </section>

      {/* 2. Village-Friendly Visual Symptom Cards */}
      <section>
        <div className="flex justify-between items-end mb-4">
          <div>
            <h2 className="text-2xl font-black text-[#0a2540] flex items-center gap-2">
              <HeartPulse className="w-6 h-6 text-[#0f766e]" /> Find Doctor by Health Problem
            </h2>
            <p className="text-sm text-slate-700">Tap any simple card below to see specialists near you</p>
          </div>
          <Link href="/search/doctors" className="text-sm font-bold text-[#0f766e] hover:underline hidden sm:inline">
            All Doctors &rarr;
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {SYMPTOMS.map((s) => (
            <Link
              key={s.label}
              href={`/search/doctors?q=${encodeURIComponent(s.q)}`}
              className="bg-white border border-slate-200 hover:border-[#0f766e] rounded-2xl p-4 text-center shadow-sm hover:shadow-md transition flex flex-col items-center justify-center min-h-[120px]"
            >
              <span className="text-3xl mb-2">{s.icon}</span>
              <span className="font-bold text-slate-900 text-sm leading-tight">{s.label}</span>
              <span className="text-xs text-slate-600 mt-1">{s.sub}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Hospital & Directory Hubs */}
      <section>
        <div className="flex justify-between items-end mb-4">
          <div>
            <h2 className="text-2xl font-black text-[#0a2540] flex items-center gap-2">
              <Building2 className="w-6 h-6 text-[#0f766e]" /> Featured Hospitals &amp; Medical Directories
            </h2>
            <p className="text-sm text-slate-700">Explore complete faculty, visiting specialists &amp; OPD schedules</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Link
            href="/vimsar"
            className="bg-white border-2 border-slate-200 hover:border-[#0a2540] rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 transition"
          >
            <div>
              <span className="inline-block bg-[#0a2540] text-[#f6df8d] text-xs font-bold px-3 py-1 rounded-full mb-2">
                GOVT. TERTIARY HOSPITAL &bull; EST. 1959
              </span>
              <h3 className="text-xl font-black text-slate-900">VIMSAR, Burla — Health Directory</h3>
              <p className="text-sm text-slate-700 mt-1">
                1,400+ indoor beds, 28+ departments, 195+ faculty members, OPD days &amp; 24&times;7 emergency directory.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f766e]">
              Open VIMSAR Directory <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link
            href="/kishori-global"
            className="bg-white border-2 border-slate-200 hover:border-[#0f766e] rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 transition"
          >
            <div>
              <span className="inline-block bg-[#0f766e] text-white text-xs font-bold px-3 py-1 rounded-full mb-2">
                NABH 24&times;7 MULTISPECIALITY &amp; IVF
              </span>
              <h3 className="text-xl font-black text-slate-900">Kishori Global Hospital, Bargarh</h3>
              <p className="text-sm text-slate-700 mt-1">
                28+ specialists, visiting super-specialists (Cardiac, Neuro, Urology), Kishori IVF &amp; online video consults.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f766e]">
              Open Kishori Global Hub <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Official ISBN Books & Directory Advertisement Tickets */}
      <section>
        <div className="flex justify-between items-end mb-4">
          <div>
            <h2 className="text-2xl font-black text-[#0a2540] flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-[#0f766e]" /> DehaPa Medical &amp; Wisdom Books (Official ISBN)
            </h2>
            <p className="text-sm text-slate-700">Published by Shyam Dash Creation &bull; Trusted patient &amp; family guides</p>
          </div>
          <Link href="/contact" className="text-sm font-bold text-[#0f766e] hover:underline hidden sm:inline">
            Order Books &rarr;
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURED_BOOKS.map((b) => (
            <Link
              key={b.isbn}
              href={b.href}
              className="bg-white border border-slate-200 border-t-4 border-t-[#d4af37] rounded-2xl p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <span className="inline-block bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-2">
                  {b.tag}
                </span>
                <h3 className="font-black text-slate-900 text-base leading-snug">{b.title}</h3>
                <p className="text-xs font-semibold text-[#0f766e] mt-1">{b.author}</p>
                <p className="text-xs text-slate-600 mt-1">ISBN: {b.isbn} &bull; {b.pages}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center">
                <span className="bg-[#0a2540] text-[#f6df8d] text-xs font-black px-2.5 py-1 rounded-full">
                  MRP {b.mrp}
                </span>
                <span className="text-xs font-bold text-[#0f766e] inline-flex items-center gap-1">
                  Details <FileText className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Responsive Google AdSense / Healthcare Partner Slot */}
      <section className="pb-2">
        <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-5 text-center">
          <div className="text-xs font-bold uppercase tracking-widest text-slate-600">
            Sponsored Healthcare Partner &bull; Google AdSense Responsive Slot (728&times;90 / 320&times;100)
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Reserved for Diagnostic Labs, Pharmacies, Medical Bookstores &amp; AdSense
          </p>
        </div>
      </section>
    </div>
  );
}
