import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  HeartPulse,
  HelpCircle,
  Info,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
  Activity,
} from "lucide-react";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { V3_CONDITION_GUIDES, getConditionBySlug } from "@/data/v3Conditions";

export async function generateStaticParams() {
  return V3_CONDITION_GUIDES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cond = getConditionBySlug(slug);
  if (!cond) {
    return { title: "Condition Not Found | DEHAPA Health Library" };
  }
  return {
    title: `${cond.name} — Symptoms, Tests (₹ Cost), Treatment & Red Flags | DEHAPA`,
    description: cond.atAGlance,
  };
}

export default async function V3ConditionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cond = getConditionBySlug(slug);

  if (!cond) {
    notFound();
  }

  const relatedConditions = V3_CONDITION_GUIDES.filter(
    (c) => c.slug !== cond.slug && (c.category === cond.category || c.deptSlug === cond.deptSlug)
  ).slice(0, 4);

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#092B4C] pb-20 lg:pb-12">
      <V3SubNav
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Health Library", href: "/v3/guides" },
          { label: "A–Z Conditions", href: "/v3/conditions" },
          { label: cond.name },
        ]}
      />

      {/* Condition Header Banner */}
      <header className="bg-gradient-to-br from-[#092B4C] via-[#0B3B66] to-[#074E78] text-white border-b border-[#D6E7F3]/20">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/v3/conditions"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7CE8DF] hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to A–Z Condition Guides
            </Link>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-white">
              <ShieldCheck className="w-3.5 h-3.5 text-[#7CE8DF]" />
              DEHAPA Clinical Review • India Edition
            </span>
          </div>

          <div className="space-y-2 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#00A99D] text-white text-xs font-extrabold">
                {cond.category}
              </span>
              {cond.localName && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-xs font-semibold">
                  {cond.localName}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight">
              {cond.name}
            </h1>
          </div>

          {/* Quick Jump Bar */}
          <nav
            aria-label="Condition sections"
            className="flex flex-wrap gap-2 pt-2"
          >
            {[
              { href: "#at-a-glance", label: "At a Glance" },
              { href: "#symptoms", label: "Symptoms" },
              { href: "#causes", label: "Causes" },
              { href: "#tests", label: "Tests & ₹ Costs" },
              { href: "#treatment", label: "Treatment & Care" },
              { href: "#red-flags", label: "108 Red Flags" },
              { href: "#faqs", label: "FAQs" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      {/* Main 2-Column Editorial Layout */}
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Content (68% -> 8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* At a Glance */}
            <section
              id="at-a-glance"
              className="bg-white rounded-2xl border border-[#D6E7F3] p-5 sm:p-6 shadow-sm space-y-3"
            >
              <h2 className="text-lg sm:text-xl font-black text-[#092B4C] flex items-center gap-2">
                <Info className="w-5 h-5 text-[#0878D1]" />
                At a Glance
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {cond.atAGlance}
              </p>
            </section>

            {/* Symptoms */}
            <section
              id="symptoms"
              className="bg-white rounded-2xl border border-[#D6E7F3] p-5 sm:p-6 shadow-sm space-y-4"
            >
              <h2 className="text-lg sm:text-xl font-black text-[#092B4C] flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#00A99D]" />
                Common Symptoms
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {cond.symptoms.map((sym, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F3F8FC] border border-[#E2EFFA] text-sm text-slate-700 font-medium"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0 mt-0.5" />
                    <span>{sym}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Causes & Risk Factors */}
            <section
              id="causes"
              className="bg-white rounded-2xl border border-[#D6E7F3] p-5 sm:p-6 shadow-sm space-y-4"
            >
              <h2 className="text-lg sm:text-xl font-black text-[#092B4C] flex items-center gap-2">
                <HeartPulse className="w-5 h-5 text-[#0878D1]" />
                Causes &amp; Risk Factors
              </h2>
              <ul className="space-y-2.5">
                {cond.causes.map((cause, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm sm:text-base text-slate-700 leading-relaxed"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#E8F4FD] text-[#0878D1] text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{cause}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Diagnostic Tests & Indian INR Costs */}
            <section
              id="tests"
              className="bg-white rounded-2xl border border-[#D6E7F3] p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg sm:text-xl font-black text-[#092B4C] flex items-center gap-2">
                  <FlaskConical className="w-5 h-5 text-[#0878D1]" />
                  Recommended Tests &amp; Approx. Indian Cost (₹)
                </h2>
                <Link
                  href="/v3/diagnostics"
                  className="text-xs font-bold text-[#0878D1] hover:underline inline-flex items-center gap-1"
                >
                  Book Diagnostic Labs <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#D6E7F3]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#F3F8FC] text-[#092B4C] border-b border-[#D6E7F3]">
                      <th className="py-3 px-4 font-extrabold">Test Name</th>
                      <th className="py-3 px-4 font-extrabold whitespace-nowrap">Approx. Cost</th>
                      <th className="py-3 px-4 font-extrabold">Why Doctors Order It</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF3FA]">
                    {cond.tests.map((test, idx) => (
                      <tr key={idx} className="hover:bg-[#F8FBFE]">
                        <td className="py-3 px-4 font-bold text-[#092B4C]">{test.name}</td>
                        <td className="py-3 px-4 font-extrabold text-[#00A99D] whitespace-nowrap">
                          {test.approxCostInr}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{test.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-500">
                * Approximate private lab rates across India/Odisha. Many tests are free or subsidized at Government Medical Colleges, CHCs, and under Ayushman Bharat / GJAY (Gopabandhu Jan Arogya Yojana).
              </p>
            </section>

            {/* Treatment & Home Care */}
            <section
              id="treatment"
              className="bg-white rounded-2xl border border-[#D6E7F3] p-5 sm:p-6 shadow-sm space-y-4"
            >
              <h2 className="text-lg sm:text-xl font-black text-[#092B4C] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#00A99D]" />
                Treatment &amp; Home Care
              </h2>
              <ul className="space-y-3">
                {cond.treatmentAndCare.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F3F8FC] border border-[#E2EFFA] text-sm text-slate-700 leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#0878D1] shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Emergency Red Flags (108) */}
            <section
              id="red-flags"
              className="bg-rose-50 rounded-2xl border-2 border-rose-200 p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg sm:text-xl font-black text-rose-900 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                  Emergency Red Flags — Call 108 Immediately
                </h2>
                <a
                  href="tel:108"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Call 108 Ambulance
                </a>
              </div>
              <ul className="space-y-2">
                {cond.redFlags.map((flag, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm font-semibold text-rose-950"
                  >
                    <span className="text-rose-600 font-black mt-0.5">•</span>
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* FAQs */}
            <section
              id="faqs"
              className="bg-white rounded-2xl border border-[#D6E7F3] p-5 sm:p-6 shadow-sm space-y-4"
            >
              <h2 className="text-lg sm:text-xl font-black text-[#092B4C] flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#0878D1]" />
                Frequently Asked Questions
              </h2>
              <div className="space-y-3">
                {cond.faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-[#F3F8FC] border border-[#E2EFFA] space-y-1.5"
                  >
                    <h3 className="text-sm sm:text-base font-extrabold text-[#092B4C]">
                      Q: {faq.q}
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Sidebar (32% -> 4 cols) */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
            {/* Consult Verified Specialists Card */}
            <div className="bg-white rounded-2xl border border-[#D6E7F3] p-5 shadow-sm space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E8F4FD] text-[#0878D1] text-[11px] font-extrabold">
                <Stethoscope className="w-3.5 h-3.5" />
                RECOMMENDED SPECIALTY
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-[#092B4C]">{cond.deptLabel}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Connect with verified {cond.deptLabel} doctors in your city or book an online video consultation on DEHAPA.
                </p>
              </div>
              <div className="space-y-2.5">
                <Link
                  href={`/v3/departments/${cond.deptSlug}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0878D1] hover:bg-[#0665B2] text-white text-sm font-bold transition"
                >
                  Browse {cond.deptLabel} Doctors
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/v3/online-consultation"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F3F8FC] hover:bg-[#E2EFFA] border border-[#D6E7F3] text-[#092B4C] text-sm font-bold transition"
                >
                  Book Video Consultation
                </Link>
              </div>
            </div>

            {/* Linked DEHAPA Medical Book */}
            {cond.bookSlug && cond.bookTitle && (
              <div className="bg-gradient-to-br from-[#092B4C] to-[#0B3B66] text-white rounded-2xl p-5 shadow-sm space-y-3">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[#7CE8DF] text-[11px] font-extrabold">
                  <BookOpen className="w-3.5 h-3.5" />
                  FREE FULL-LENGTH BOOK
                </div>
                <h3 className="text-base sm:text-lg font-black leading-snug">
                  {cond.bookTitle}
                </h3>
                <p className="text-xs text-white/80 leading-relaxed">
                  Read complete chapters, patient stories, diet charts, and Myth vs. Fact guides authored by senior Indian doctors.
                </p>
                <Link
                  href={`/v3/guides/${cond.bookSlug}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#00A99D] hover:bg-[#009488] text-white text-sm font-bold transition"
                >
                  Read Full Book Free
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}

            {/* Diagnostic Lab Link */}
            <div className="bg-white rounded-2xl border border-[#D6E7F3] p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-black text-[#092B4C] flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-[#00A99D]" />
                Need Diagnostic Tests?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Compare NABL-accredited diagnostic centers and test packages across Odisha and India.
              </p>
              <Link
                href="/v3/diagnostics"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0878D1] hover:underline"
              >
                Explore Diagnostic Centers <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Related Conditions */}
            {relatedConditions.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#D6E7F3] p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-black text-[#092B4C]">Related Condition Guides</h3>
                <div className="space-y-2">
                  {relatedConditions.map((rel) => (
                    <Link
                      key={rel.slug}
                      href={`/v3/conditions/${rel.slug}`}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#F3F8FC] hover:bg-[#E2EFFA] text-xs font-bold text-[#092B4C] transition"
                    >
                      <span>{rel.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#0878D1] shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>

      <V3MobileBottomNav />
    </div>
  );
}
