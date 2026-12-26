import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { ShieldCheck, Clock, Video, MessageSquare, BookOpen, Stethoscope, Building2 } from "lucide-react";
import kishoriData from "@/data/kishori.json";

export const metadata: Metadata = {
  title: "Kishori Global Hospital, Bargarh — Specialists & Video Consult | DehaPa.com",
  description: kishoriData.hospital.tagline,
};

function photoPath(fn: string, maxW = 380): string {
  if (!fn) return "";
  const stem = fn.replace(/\.[^.]+$/, "").replace(/ /g, "_");
  return `/kishori/${stem}_${maxW}.jpg`;
}

export default function KishoriGlobalPage() {
  const { hospital, leadership, facilities, doctors } = kishoriData;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Hospital Hero */}
      <section className="bg-[#0a2540] text-white border-b-4 border-[#d4af37]">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <span className="inline-block bg-[#0f766e] text-white text-xs font-bold tracking-wider uppercase px-3 py-1 rounded-full mb-3">
              NABH-Certified &bull; 24&times;7 Multispeciality &amp; IVF
            </span>
            <h1 className="text-3xl md:text-4xl font-black text-white leading-tight">
              {hospital.name}
            </h1>
            <p className="text-slate-200 mt-2 text-base">
              {hospital.address} &bull; <span className="text-[#f6df8d] font-semibold">{hospital.googleRating}</span>
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <a
                href="#doctors"
                className="inline-flex items-center gap-2 bg-[#0f766e] hover:bg-teal-600 text-white font-bold px-5 py-3 rounded-xl transition"
              >
                <Video className="w-4 h-4" /> See Online &amp; Visiting Doctors ({doctors.length})
              </a>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 bg-[#f6df8d] hover:bg-amber-300 text-[#0a2540] font-bold px-5 py-3 rounded-xl transition"
              >
                <MessageSquare className="w-4 h-4" /> Free Inquiry to DehaPa Desk
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border-2 border-[#d4af37] shadow-xl bg-slate-900">
              <img
                src={photoPath(hospital.buildingPhoto, 1200)}
                alt={hospital.name}
                className="w-full h-60 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Leadership Vision */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-10">
        <h2 className="text-2xl font-black text-[#0a2540] mb-5 flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#0f766e]" /> Hospital Leadership
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {leadership.map((l) => (
            <div key={l.name} className="bg-white border border-slate-200 border-t-4 border-t-[#0f766e] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <img
                  src={photoPath(l.photo, 380)}
                  alt={l.name}
                  className="w-16 h-16 rounded-xl object-cover object-top border border-slate-300 bg-slate-100"
                />
                <div>
                  <div className="text-xs font-bold uppercase text-[#0f766e]">{l.role}</div>
                  <div className="font-bold text-slate-900">{l.name}</div>
                  <div className="text-xs text-slate-600">{l.creds}</div>
                </div>
              </div>
              <p className="text-sm text-slate-700 italic line-clamp-4">&ldquo;{l.message}&rdquo;</p>
            </div>
          ))}
        </div>
      </section>

      {/* Facilities & Packages */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-6">
        <h2 className="text-2xl font-black text-[#0a2540] mb-5 flex items-center gap-2">
          <Building2 className="w-6 h-6 text-[#0f766e]" /> Facilities &amp; Health Packages
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {facilities.map((f) => (
            <div key={f.title} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <img src={`/kishori/${f.image.replace(".jpg", "_1100.jpg")}`} alt={f.title} className="w-full h-36 object-cover" />
              <div className="p-4">
                <span className="inline-block bg-teal-50 text-[#0f766e] text-[11px] font-bold px-2 py-0.5 rounded-full mb-1">
                  {f.tag}
                </span>
                <h3 className="font-bold text-slate-900 text-sm mb-1">{f.title}</h3>
                <p className="text-xs text-slate-700 line-clamp-3">{f.summary}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Specialist Doctors Roster (No Phone Numbers) */}
      <section id="doctors" className="max-w-7xl mx-auto px-4 md:px-8 py-10">
        <h2 className="text-2xl font-black text-[#0a2540] mb-2 flex items-center gap-2">
          <Stethoscope className="w-6 h-6 text-[#0f766e]" /> Specialist Doctors ({doctors.length})
        </h2>
        <p className="text-sm text-slate-700 mb-6">
          Book paid online video consultations or inquire via DehaPa Helpdesk. Personal doctor phone numbers are kept private.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((d) => (
            <div key={d.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex gap-3 items-start">
              <img
                src={d.photo ? photoPath(d.photo, 380) : "/images/doctor.png"}
                alt={d.name}
                className="w-16 h-20 rounded-xl object-cover object-top border border-slate-200 bg-slate-100 flex-shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full mb-1">
                  <Clock className="w-3 h-3" /> {d.opdSchedule}
                </div>
                <div className="font-bold text-slate-900 text-sm truncate">{d.name}</div>
                <div className="text-xs font-semibold text-[#0f766e] truncate">{d.role}</div>
                <div className="text-xs text-slate-600 line-clamp-1 mt-0.5">{d.qualification}</div>
                <div className="mt-2.5 flex gap-2">
                  <Link
                    href={`/doctor/${d.id}`}
                    className="bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition"
                  >
                    Consult / Profile &rarr;
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Books by Chairman Dr. Pyarilal Tripathy */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-6">
        <div className="bg-[#0a2540] text-white border-2 border-[#d4af37] rounded-2xl p-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#f6df8d] flex items-center gap-1.5 mb-1">
              <BookOpen className="w-4 h-4" /> Official DehaPa Medical Books &bull; Shyam Dash Creation
            </div>
            <h3 className="text-xl font-black text-white">Authored by Chairman Dr. Pyarilal Tripathy</h3>
            <p className="text-sm text-slate-200 mt-1">
              <strong>Pregnancy and Motherhood</strong> (ISBN 978-81-186300-3-6) &bull;{" "}
              <strong>The Complete Fertility Guide</strong> (ISBN 978-81-186300-2-9) &bull; MRP ₹700/-
            </p>
          </div>
          <Link
            href="/contact"
            className="bg-[#f6df8d] hover:bg-amber-300 text-[#0a2540] font-black text-sm px-5 py-3 rounded-xl whitespace-nowrap transition"
          >
            Order Books / Ask Desk &rarr;
          </Link>
        </div>
      </section>
    </main>
  );
}
