"use client";

import React from "react";
import Link from "next/link";
import {
  Stethoscope,
  Building2,
  FlaskConical,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";

export default function V3ProvidersPage() {
  const cards = [
    {
      icon: Stethoscope,
      title: "For Doctors & Specialists",
      badge: "INDIVIDUAL PHYSICIANS",
      bg: "bg-[#EDF6FF] border-[#CFE4F5]",
      desc: "Claim or create your 8-tab digital profile with qualifications, hospital affiliations, clinical expertise, and published OPD timings.",
      bullets: [
        "Verified medical credential badge",
        "Direct link from DEHAPA Health Library chapters",
        "Early priority for Phase 2 Video Consults",
      ],
      href: "/join?role=doctor",
      cta: "Register / Claim Doctor Profile",
    },
    {
      icon: Building2,
      title: "For Hospitals & Nursing Homes",
      badge: "INSTITUTIONS",
      bg: "bg-[#EAF8F5] border-[#BCE8DF]",
      desc: "Showcase your hospital campus, key leadership, all clinical departments, affiliated doctors, and 24×7 emergency services.",
      bullets: [
        "Dedicated Hospital + Department profile pages",
        "Department-wise doctor directory grouping",
        "24×7 Emergency & bed infrastructure highlights",
      ],
      href: "/portal/hospital",
      cta: "Register / Manage Hospital",
    },
    {
      icon: FlaskConical,
      title: "For Diagnostic & Pathology Labs",
      badge: "DIAGNOSTICS & IMAGING",
      bg: "bg-[#EEF3FF] border-[#D4DFFC]",
      desc: "List your MRI, CT, ultrasound, pathology, and blood testing services so patients across cities and districts can find you.",
      bullets: [
        "Dedicated Diagnostic Center profile page",
        "Test menu & equipment showcase",
        "Ready for Phase 2 Home Sample Collection",
      ],
      href: "/portal/lab",
      cta: "Register Diagnostic Center",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F3F8FC] pb-20 lg:pb-12">
      <V3SubNav breadcrumbs={[{ label: "For Providers" }]} />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <section
          style={{
            background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 55%, #D9F1F3 100%)",
            boxShadow: "0 4px 14px rgba(9,43,76,0.07)",
          }}
          className="rounded-[16px] border border-[#C9E2F5] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 bg-[#E7F7EF] border border-[#B8E8D0] text-[#087A56] text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" /> Provider Onboarding • Phase 1
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">
              Partner With DEHAPA — India&rsquo;s Trusted Healthcare Network
            </h1>
            <p className="text-sm sm:text-base text-[#52677D] leading-relaxed">
              Join verified doctors, tertiary medical colleges, private hospitals, and diagnostic centers building transparent, patient-first digital healthcare across Odisha and India.
            </p>
          </div>

          <div className="bg-white border border-[#CFE4F5] rounded-[14px] p-5 lg:w-80 shrink-0 space-y-2">
            <div className="flex items-center gap-2 text-[#092B4C] font-black text-sm">
              <BookOpen className="w-4 h-4 text-[#0878D1]" /> Author a Patient Guide?
            </div>
            <p className="text-xs text-[#52677D] leading-relaxed">
              Senior specialists can also collaborate with Shyam Dash Creation &amp; DEHAPA to publish patient education books in our free Health Library.
            </p>
            <Link href="/v3/guides" className="inline-flex items-center gap-1 text-xs font-bold text-[#0878D1] hover:underline">
              Explore Health Library &rarr;
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.title}
                className={`${c.bg} border rounded-[14px] p-6 flex flex-col justify-between space-y-5`}
                style={{ boxShadow: "0 4px 14px rgba(9,43,76,0.06)" }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-white border border-[#D6E7F3] flex items-center justify-center text-[#0878D1]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#0878D1] bg-white px-2.5 py-1 rounded-full border border-[#CFE4F5]">
                      {c.badge}
                    </span>
                  </div>
                  <h2 className="text-lg font-black text-[#092B4C]">{c.title}</h2>
                  <p className="text-sm text-[#52677D] leading-relaxed">{c.desc}</p>
                  <ul className="space-y-2 pt-1">
                    {c.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-xs font-semibold text-[#102A43]">
                        <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={c.href}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-[#092B4C] hover:bg-slate-900 text-white text-sm font-bold py-3 px-4 rounded-[10px] transition"
                >
                  {c.cta} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            );
          })}
        </section>
      </main>

      <V3MobileBottomNav active="home" />
    </div>
  );
}
