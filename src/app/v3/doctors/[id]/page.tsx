"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Building2,
  Calendar,
  MapPin,
  Video,
  Share2,
  MessageSquare,
  Stethoscope,
  GraduationCap,
  ShieldCheck,
  Clock,
  ArrowRight,
  Info,
  Sparkles,
} from "lucide-react";
import seedDoctors from "@/data/seed_doctors.json";
import { V3_HOSPITALS } from "@/data/v3Catalog";
import { PHASE2_BOOKING_ENABLED, PHASE2_VIDEO_ENABLED, PHASE1_BANNER_TEXT } from "@/lib/phaseFlags";
import { getRealPhotoUrl, getInitials } from "@/lib/avatar";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { V3DoctorCard } from "@/components/v3/V3DoctorCard";

export default function V3DoctorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [consultTab, setConsultTab] = useState<"opd" | "online">("opd");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const seedMatch = (seedDoctors as any[]).find(
          (d) => d.id === id || d.customSlug === id
        );
        let resolved: any = seedMatch || null;

        try {
          const { doc, getDoc } = await import("firebase/firestore");
          const { db } = await import("@/lib/firebase");
          const snap = await getDoc(doc(db, "directory", id));
          if (snap.exists()) {
            resolved = { ...(resolved || {}), id, ...snap.data() };
          }
        } catch {
          // fallback to seedMatch
        }

        setProfile(resolved);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [id]);

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: profile?.name || "Doctor Profile", url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // ignore cancel
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5FAFD]">
        <V3SubNav active="doctors" />
        <div className="max-w-[1280px] mx-auto px-4 py-20 flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-4 border-[#0878D1] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-600">Loading doctor profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F5FAFD]">
        <V3SubNav active="doctors" breadcrumbs={[{ label: "Doctors", href: "/v3/doctors" }, { label: "Not Found" }]} />
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-[#DCE7F0] rounded-2xl p-8 shadow-sm">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h1 className="text-xl font-black text-[#092B4C]">Doctor Profile Not Found</h1>
            <p className="text-sm text-slate-600 mt-2">
              We could not find a doctor record matching this link. Please browse our verified Doctors Directory.
            </p>
            <Link
              href="/v3/doctors"
              className="mt-5 inline-flex items-center gap-2 bg-[#0878D1] text-white text-sm font-bold px-5 py-2.5 rounded-xl"
            >
              Browse All Doctors &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const photo = getRealPhotoUrl(profile.image || profile.profileImage);
  const specialty = profile.subCategory || profile.department || profile.category || "Medical Specialist";
  const affiliations: any[] = Array.isArray(profile.affiliations) && profile.affiliations.length > 0
    ? profile.affiliations
    : (Array.isArray(profile.hospitalSlugs) ? profile.hospitalSlugs : []).map((slug: string) => {
        const h = V3_HOSPITALS.find((x) => x.slug === slug);
        return {
          entitySlug: slug,
          entityName: h?.name || slug,
          role: profile.designation || specialty,
          opdDays: profile.opdTimings || "OPD Schedule Available at Hospital",
        };
      });

  const primaryHospital = affiliations[0]?.entityName || profile.city || "Odisha Healthcare Network";
  const relatedDoctors = (seedDoctors as any[])
    .filter((d) => d.id !== profile.id && (d.subCategory || "").toLowerCase() === specialty.toLowerCase())
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-[#F5FAFD] text-slate-900 pb-20 md:pb-12">
      <V3SubNav
        active="doctors"
        breadcrumbs={[
          { label: "Doctors", href: "/v3/doctors" },
          { label: specialty, href: `/v3/doctors?q=${encodeURIComponent(specialty)}` },
          { label: profile.name },
        ]}
      />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 1. Profile Header Card */}
        <section className="bg-white border border-[#DCE7F0] rounded-2xl p-5 sm:p-7 shadow-[0_4px_16px_rgba(9,43,76,0.06)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              {/* Portrait (180x220 style) */}
              <div className="w-36 h-44 sm:w-44 sm:h-52 rounded-2xl overflow-hidden border border-[#DCE7F0] bg-[#092B4C] shrink-0 flex items-center justify-center shadow-sm">
                {photo ? (
                  <img src={photo} alt={profile.name} className="w-full h-full object-cover object-top" />
                ) : (
                  <span className="text-4xl font-black text-white tracking-wider">{getInitials(profile.name)}</span>
                )}
              </div>

              {/* Identity & Distinct Verification Badges */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {profile.verifiedByDoctor ? (
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Profile Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold px-2.5 py-1 rounded-full">
                      <AlertCircle className="w-3.5 h-3.5" /> Unclaimed Profile
                    </span>
                  )}
                  {affiliations.length > 0 && (
                    <span className="inline-flex items-center gap-1 bg-[#eaf5ff] text-[#0878D1] border border-[#D5E6F5] text-xs font-bold px-2.5 py-1 rounded-full">
                      <Building2 className="w-3.5 h-3.5" /> Hospital Affiliation Listed
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">
                  {profile.name}
                </h1>
                {profile.qualification && (
                  <p className="text-sm sm:text-base font-semibold text-slate-700 mt-1">
                    {profile.qualification}
                  </p>
                )}
                {profile.designation && (
                  <p className="text-sm font-bold text-[#0878D1] mt-1">{profile.designation}</p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#092B4C]">
                    <Building2 className="w-4 h-4 text-[#00A99D]" /> {primaryHospital}
                  </span>
                  {profile.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-4 h-4 text-slate-400" /> {profile.city}
                      {profile.state ? `, ${profile.state}` : ""}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="bg-[#eaf5ff] text-[#0878D1] border border-[#D5E6F5] text-xs font-bold px-3 py-1 rounded-full">
                    {specialty}
                  </span>
                  {profile.opdTimings && (
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold px-3 py-1 rounded-full">
                      <Calendar className="w-3.5 h-3.5" /> {profile.opdTimings}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right Action Cluster */}
            <div className="flex flex-col gap-2.5 lg:w-72 shrink-0">
              <Link
                href={`/contact?doctor=${encodeURIComponent(profile.name)}&id=${encodeURIComponent(profile.id)}`}
                className="inline-flex items-center justify-center gap-2 bg-[#092B4C] hover:bg-[#0878D1] text-white font-bold text-sm px-5 py-3 rounded-xl shadow-sm transition"
              >
                <MessageSquare className="w-4 h-4" />
                {PHASE2_BOOKING_ENABLED ? "Book OPD Appointment" : "Send Inquiry via DehaPa"}
              </Link>
              <a
                href="#consult-panel"
                onClick={() => setConsultTab("online")}
                className="inline-flex items-center justify-center gap-2 bg-[#00A99D] hover:bg-teal-700 text-white font-bold text-sm px-5 py-3 rounded-xl shadow-sm transition"
              >
                <Video className="w-4 h-4" />
                {PHASE2_VIDEO_ENABLED ? "Consult Online (Video)" : "Online Consult (Phase 2)"}
              </a>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href="#opd"
                  className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-[#092B4C] border border-[#DCE7F0] text-xs font-bold py-2.5 px-3 rounded-xl transition"
                >
                  <Clock className="w-3.5 h-3.5 text-[#0878D1]" /> OPD Schedule
                </a>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-[#092B4C] border border-[#DCE7F0] text-xs font-bold py-2.5 px-3 rounded-xl transition cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#0878D1]" /> {copied ? "Copied!" : "Share"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Sticky Section Tabs */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border border-[#DCE7F0] rounded-xl px-3 py-2 shadow-xs flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { label: "Overview", href: "#overview" },
            { label: "Qualifications & Info", href: "#info" },
            { label: "Hospitals & Clinics", href: "#hospitals" },
            { label: "OPD Schedule", href: "#opd" },
          ].map((tab) => (
            <a
              key={tab.href}
              href={tab.href}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-[#092B4C] hover:bg-[#eaf5ff] hover:text-[#0878D1] whitespace-nowrap transition"
            >
              {tab.label}
            </a>
          ))}
        </div>

        {/* 3. 68% / 32% Split Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 68% Main Content */}
          <div className="lg:col-span-8 space-y-6">
            {/* Overview */}
            <section id="overview" className="bg-white border border-[#DCE7F0] rounded-2xl p-6 shadow-[0_3px_10px_rgba(9,43,76,0.05)]">
              <h2 className="text-lg font-black text-[#092B4C] flex items-center gap-2 mb-3">
                <Stethoscope className="w-5 h-5 text-[#0878D1]" /> About {profile.name}
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {profile.about ||
                  `${profile.name} is a listed ${specialty} specialist affiliated with ${primaryHospital}.`}
              </p>

              {/* Confirmed Info Grid */}
              <div id="info" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-5">
                <div className="bg-[#F5FAFD] border border-[#DCE7F0] rounded-xl p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Specialty</div>
                  <div className="text-xs font-bold text-[#092B4C] mt-1">{specialty}</div>
                </div>
                <div className="bg-[#F5FAFD] border border-[#DCE7F0] rounded-xl p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Qualification</div>
                  <div className="text-xs font-bold text-[#092B4C] mt-1">
                    {profile.qualification || "Not yet updated"}
                  </div>
                </div>
                <div className="bg-[#F5FAFD] border border-[#DCE7F0] rounded-xl p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Primary Hospital</div>
                  <div className="text-xs font-bold text-[#092B4C] mt-1">{primaryHospital}</div>
                </div>
                <div className="bg-[#F5FAFD] border border-[#DCE7F0] rounded-xl p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Location</div>
                  <div className="text-xs font-bold text-[#092B4C] mt-1">
                    {profile.city || "Odisha, India"}
                  </div>
                </div>
              </div>
            </section>

            {/* Hospital Affiliations */}
            <section id="hospitals" className="bg-white border border-[#DCE7F0] rounded-2xl p-6 shadow-[0_3px_10px_rgba(9,43,76,0.05)]">
              <h2 className="text-lg font-black text-[#092B4C] flex items-center gap-2 mb-4">
                <Building2 className="w-5 h-5 text-[#00A99D]" /> Hospitals &amp; Consultation Locations
              </h2>
              {affiliations.length > 0 ? (
                <div className="space-y-3">
                  {affiliations.map((aff: any, idx: number) => {
                    const hospMeta = V3_HOSPITALS.find((h) => h.slug === aff.entitySlug);
                    return (
                      <div
                        key={idx}
                        className="border border-[#DCE7F0] bg-[#F5FAFD] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          {hospMeta?.image && (
                            <img
                              src={hospMeta.image}
                              alt={aff.entityName}
                              className="w-20 h-14 rounded-lg object-cover border border-[#DCE7F0] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-black text-[#092B4C] text-sm truncate">{aff.entityName}</div>
                            {aff.role && <div className="text-xs font-semibold text-[#0878D1] mt-0.5">{aff.role}</div>}
                            {aff.opdDays && (
                              <div className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-[#00A99D]" /> {aff.opdDays}
                              </div>
                            )}
                          </div>
                        </div>
                        {aff.entitySlug && (
                          <Link
                            href={`/v3/hospitals/${aff.entitySlug}`}
                            className="inline-flex items-center justify-center gap-1 bg-white hover:bg-[#eef7ff] text-[#0878D1] border border-[#D5E6F5] text-xs font-bold px-4 py-2 rounded-lg shrink-0 transition"
                          >
                            View Hospital &rarr;
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-600">Hospital affiliation details will appear once verified.</p>
              )}
            </section>

            {/* Claim & Verify Panel (ONLY on Individual Doctor Profile Page) */}
            {!profile.verifiedByDoctor && (
              <section className="bg-gradient-to-br from-[#092B4C] via-[#0c4a6e] to-[#0878D1] text-white rounded-2xl p-6 shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1 bg-amber-300/20 text-[#f6df8d] text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-2">
                      <ShieldCheck className="w-3.5 h-3.5" /> For Healthcare Professionals
                    </span>
                    <h2 className="text-xl font-black text-white">Is this your professional profile?</h2>
                    <p className="text-xs sm:text-sm text-slate-200 mt-1.5 leading-relaxed">
                      This initial listing was compiled from public institutional records. Claim and verify your DEHAPA profile to update qualifications, manage OPD timings, add clinics, and prepare for Phase 2 teleconsultation.
                    </p>
                  </div>
                  <Link
                    href={`/claim?id=${encodeURIComponent(profile.id)}&type=doctor`}
                    className="inline-flex items-center justify-center gap-2 bg-[#facc15] hover:bg-amber-300 text-[#092B4C] font-black text-xs sm:text-sm px-5 py-3 rounded-xl shadow-md shrink-0 transition"
                  >
                    Claim &amp; Verify My Profile <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </section>
            )}
          </div>

          {/* Right 32% Consultation & Phase 1/2 Panel */}
          <aside id="consult-panel" className="lg:col-span-4 space-y-5 lg:sticky lg:top-16">
            <div id="opd" className="bg-white border border-[#DCE7F0] rounded-2xl p-5 shadow-[0_4px_16px_rgba(9,43,76,0.06)]">
              <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-[#0878D1]" /> Consultation &amp; Availability
              </h2>

              <div className="grid grid-cols-2 gap-1.5 bg-[#F5FAFD] p-1 rounded-xl border border-[#DCE7F0] mb-4">
                <button
                  type="button"
                  onClick={() => setConsultTab("opd")}
                  className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    consultTab === "opd" ? "bg-[#092B4C] text-white" : "text-slate-600 hover:text-[#092B4C]"
                  }`}
                >
                  In-Person OPD
                </button>
                <button
                  type="button"
                  onClick={() => setConsultTab("online")}
                  className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    consultTab === "online" ? "bg-[#00A99D] text-white" : "text-slate-600 hover:text-[#092B4C]"
                  }`}
                >
                  Online Consult
                </button>
              </div>

              {consultTab === "opd" ? (
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-500 uppercase text-[10px]">Primary Location</div>
                    <div className="font-bold text-[#092B4C] text-sm mt-0.5">{primaryHospital}</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-500 uppercase text-[10px]">Published OPD Schedule</div>
                    <div className="font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 mt-1">
                      {profile.opdTimings || "Check hospital OPD desk for timings"}
                    </div>
                  </div>
                  <Link
                    href={`/contact?doctor=${encodeURIComponent(profile.name)}&id=${encodeURIComponent(profile.id)}`}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-xs py-3 px-4 rounded-xl transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {PHASE2_BOOKING_ENABLED ? "Book OPD Appointment" : "Send Inquiry to DehaPa Helpdesk"}
                  </Link>
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-amber-900">
                    <div className="font-black flex items-center gap-1.5 text-xs">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      {PHASE2_VIDEO_ENABLED ? "Video Consultation Available" : "Planned for Phase 2"}
                    </div>
                    <p className="mt-1 leading-relaxed text-[11px]">
                      {PHASE2_VIDEO_ENABLED
                        ? "Schedule a secure video consultation."
                        : "Direct online video consultation is planned for Phase 2 once the doctor activates their schedule. You can submit an inquiry to the DehaPa Helpdesk now."}
                    </p>
                  </div>
                  <Link
                    href={`/contact?doctor=${encodeURIComponent(profile.name)}&mode=video`}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#00A99D] hover:bg-teal-700 text-white font-bold text-xs py-3 px-4 rounded-xl transition"
                  >
                    <MessageSquare className="w-4 h-4" /> Request Callback via DehaPa
                  </Link>
                </div>
              )}
            </div>

            <div className="bg-[#eaf5ff] border border-[#D5E6F5] rounded-2xl p-4 text-xs text-[#092B4C]">
              <div className="font-black flex items-center gap-1.5 mb-1">
                <Info className="w-4 h-4 text-[#0878D1]" /> Phase 1 Directory Notice
              </div>
              <p className="text-slate-700 leading-relaxed">{PHASE1_BANNER_TEXT}</p>
            </div>
          </aside>
        </div>

        {/* Related Specialists */}
        {relatedDoctors.length > 0 && (
          <section className="pt-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black text-[#092B4C]">More {specialty} Specialists</h2>
              <Link
                href={`/v3/doctors?q=${encodeURIComponent(specialty)}`}
                className="text-xs font-bold text-[#0878D1] hover:underline"
              >
                View All &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {relatedDoctors.map((docItem) => (
                <V3DoctorCard key={docItem.id} docItem={docItem} />
              ))}
            </div>
          </section>
        )}
      </main>

      <V3MobileBottomNav active="doctors" />
    </div>
  );
}
