"use client";

import React from "react";
import Link from "next/link";
import {
  Video,
  CalendarCheck,
  FileText,
  Stethoscope,
  Building2,
  ShieldCheck,
  ArrowRight,
  Clock,
} from "lucide-react";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";

export default function V3OnlineConsultationPage() {
  return (
    <div className="min-h-screen bg-[#F3F8FC] pb-20 lg:pb-12">
      <V3SubNav
        active="consult"
        breadcrumbs={[{ label: "Online Consultation" }]}
      />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Hero */}
        <section
          style={{
            background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 55%, #D9F1F3 100%)",
            boxShadow: "0 4px 14px rgba(9,43,76,0.07)",
          }}
          className="rounded-[16px] border border-[#C9E2F5] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 bg-[#F1EEFF] border border-[#DDD5FF] text-indigo-900 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full">
              <Clock className="w-3.5 h-3.5" /> Planned for Phase 2
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">
              DEHAPA Online Video Consultation
            </h1>
            <p className="text-sm sm:text-base text-[#52677D] leading-relaxed">
              DEHAPA is currently in <strong>Phase 1 (Verified Healthcare Directory &amp; Provider Onboarding)</strong>.
              Direct video consultations and online slot booking will launch in <strong>Phase 2</strong> with verified doctors across Odisha and India.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/v3/doctors"
                className="inline-flex items-center gap-2 bg-[#092B4C] hover:bg-slate-900 text-white text-sm font-bold px-5 py-3 rounded-[10px] transition"
              >
                <Stethoscope className="w-4 h-4" /> Browse Verified Doctors (OPD)
              </Link>
              <Link
                href="/v3/hospitals"
                className="inline-flex items-center gap-2 bg-white hover:bg-sky-50 text-[#092B4C] border border-[#C9E2F5] text-sm font-bold px-5 py-3 rounded-[10px] transition"
              >
                <Building2 className="w-4 h-4 text-[#0878D1]" /> Explore Hospitals
              </Link>
            </div>
          </div>

          <div className="bg-[#F1EEFF] border border-[#DDD5FF] rounded-[14px] p-5 lg:w-80 shrink-0 space-y-2">
            <div className="flex items-center gap-2 text-indigo-950 font-black text-sm">
              <Video className="w-5 h-5 text-indigo-700" /> Phase 2 Telehealth Roadmap
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              No dummy slots or unverified video calls are shown in Phase 1. Every listed doctor displays verified qualifications, hospital affiliation, and published in-person OPD information.
            </p>
          </div>
        </section>

        {/* 3 Planned Features */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: Video,
              title: "HD Specialist Video Consults",
              desc: "Connect face-to-face with verified specialists from home—especially helpful for follow-up visits and rural families.",
              bg: "bg-[#EDF6FF] border-[#CFE4F5]",
            },
            {
              icon: CalendarCheck,
              title: "Verified OPD & Slot Scheduling",
              desc: "Real-time doctor-confirmed schedules without guesswork or unverified third-party timings.",
              bg: "bg-[#EAF8F5] border-[#BCE8DF]",
            },
            {
              icon: FileText,
              title: "Digital Follow-Up Summaries",
              desc: "Structured visit summaries paired with DEHAPA's free specialist-authored Patient Health Guides.",
              bg: "bg-[#EEF3FF] border-[#D4DFFC]",
            },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className={`${c.bg} border rounded-[14px] p-5 space-y-2`}>
                <Icon className="w-6 h-6 text-[#0878D1]" />
                <h2 className="text-base font-black text-[#092B4C]">{c.title}</h2>
                <p className="text-sm text-[#52677D] leading-relaxed">{c.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Doctor Onboarding CTA */}
        <section
          style={{ background: "linear-gradient(110deg, #092B4C, #075A91)" }}
          className="rounded-[14px] p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider text-amber-300">
              <ShieldCheck className="w-4 h-4" /> For Healthcare Professionals
            </span>
            <h3 className="text-lg font-black text-white">Are You a Doctor Interested in Phase 2 Telehealth?</h3>
            <p className="text-xs sm:text-sm text-slate-200 max-w-xl">
              Claim and verify your DEHAPA profile in Phase 1 so your digital clinic is ready when online consultations open.
            </p>
          </div>
          <Link
            href="/join?role=doctor"
            className="inline-flex items-center justify-center gap-1.5 bg-[#FFC928] hover:bg-amber-300 text-[#092B4C] font-black text-sm px-5 py-3 rounded-[10px] shrink-0 transition"
          >
            Join as a Doctor <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </main>

      <V3MobileBottomNav active="home" />
    </div>
  );
}
