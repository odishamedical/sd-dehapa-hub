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
  Heart,
  FileText,
  Languages,
  Briefcase,
  ClipboardList,
  Star,
  Edit3,
} from "lucide-react";
import seedDoctors from "@/data/seed_doctors.json";
import { V3_HOSPITALS } from "@/data/v3Catalog";
import { PHASE2_BOOKING_ENABLED, PHASE2_VIDEO_ENABLED, PHASE1_BANNER_TEXT } from "@/lib/phaseFlags";
import { getRealPhotoUrl, getInitials } from "@/lib/avatar";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { V3DoctorCard } from "@/components/v3/V3DoctorCard";
import { V3VerificationBadge, V3UnverifiedModal } from "@/components/v3/V3VerificationModal";

function EmptySectionState({
  icon: Icon,
  title,
  message,
  isUnclaimed,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  message: string;
  isUnclaimed: boolean;
}) {
  return (
    <div className="bg-[#FFF8EB] border border-amber-200/80 rounded-xl p-5 flex items-start gap-3.5">
      <div className="w-10 h-10 rounded-xl bg-white border border-amber-200 text-[#0878D1] flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="font-black text-[#102A43] text-sm">{title}</div>
        <p className="text-sm text-[#52677D] mt-1 leading-relaxed">{message}</p>
        {isUnclaimed ? (
          <a
            href="#claim-profile-banner"
            className="inline-block text-xs font-bold text-[#0878D1] hover:underline mt-2"
          >
            Are you this doctor? Claim your profile below &rarr;
          </a>
        ) : (
          <Link
            href="/portal/doctor/express"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0878D1] hover:underline mt-2"
          >
            <Edit3 className="w-3.5 h-3.5" /> Add Information
          </Link>
        )}
      </div>
    </div>
  );
}

export default function V3DoctorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [consultTab, setConsultTab] = useState<"opd" | "online">("opd");
  const [activeTab, setActiveTab] = useState<
    "overview" | "qualifications" | "experience" | "expertise" | "hospitals" | "opd" | "services" | "reviews"
  >("overview");
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [unverifiedModalAction, setUnverifiedModalAction] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      const seedMatch = (seedDoctors as any[]).find(
        (d) => d.id === id || d.customSlug === id
      );
      if (seedMatch) {
        setProfile(seedMatch);
        setLoading(false);
      }

      try {
        const { doc, getDoc } = await import("firebase/firestore");
        const { db } = await import("@/lib/firebase");
        const snap = await getDoc(doc(db, "directory", id));
        if (snap.exists()) {
          setProfile((prev: any) => ({ ...(prev || {}), id, ...snap.data() }));
        }
      } catch {
        // fallback to seedMatch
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
              We could not find a doctor record matching this link. Please browse our Doctors Directory.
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
  const isUnclaimed = !profile.verifiedByDoctor;

  const affiliations: any[] =
    Array.isArray(profile.affiliations) && profile.affiliations.length > 0
      ? profile.affiliations
      : (Array.isArray(profile.hospitalSlugs) ? profile.hospitalSlugs : []).map((slug: string) => {
          const h = V3_HOSPITALS.find((x) => x.slug === slug);
          return {
            entitySlug: slug,
            entityName: h?.name || slug,
            role: profile.designation || specialty,
            opdDays: profile.opdTimings || "",
          };
        });

  const primaryHospital = affiliations[0]?.entityName || profile.city || "Information not yet provided";
  const expertiseItems: string[] = Array.isArray(profile.expertise) ? profile.expertise : [];
  const serviceItems: string[] = Array.isArray(profile.services) ? profile.services : [];
  const experienceItems: string[] = Array.isArray(profile.experienceHistory) ? profile.experienceHistory : [];
  const reviewItems: any[] = Array.isArray(profile.patientReviews) ? profile.patientReviews : [];

  const relatedDoctors = (seedDoctors as any[])
    .filter((d) => d.id !== profile.id && (d.subCategory || "").toLowerCase() === specialty.toLowerCase())
    .slice(0, 3);

  const TABS = [
    { key: "overview" as const, label: "Overview", href: "#overview", icon: Info },
    { key: "qualifications" as const, label: "Qualifications", href: "#qualifications", icon: GraduationCap },
    { key: "experience" as const, label: "Experience", href: "#experience", icon: Briefcase },
    { key: "expertise" as const, label: "Expertise", href: "#expertise", icon: Stethoscope },
    { key: "hospitals" as const, label: "Hospitals & Clinics", href: "#hospitals", icon: Building2 },
    { key: "opd" as const, label: "OPD Schedule", href: "#opd", icon: Calendar },
    { key: "services" as const, label: "Services", href: "#services", icon: ClipboardList },
    { key: "reviews" as const, label: "Reviews", href: "#reviews", icon: Star },
  ];

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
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
        <section
          style={{ background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 55%, #D9F1F3 100%)" }}
          className="border border-[#C9E2F5] rounded-[16px] p-5 sm:p-7 shadow-[0_4px_14px_rgba(9,43,76,0.07)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row gap-5 items-start min-w-0 w-full">
              {/* Prominent Portrait */}
              <div className="w-40 h-48 sm:w-44 sm:h-52 rounded-2xl overflow-hidden border border-[#DCE7F0] bg-[#092B4C] shrink-0 flex items-center justify-center shadow-sm">
                {photo ? (
                  <img src={photo} alt={profile.name} className="w-full h-full object-cover object-top" />
                ) : (
                  <span className="text-4xl font-black text-white tracking-wider">{getInitials(profile.name)}</span>
                )}
              </div>

              {/* Identity & Distinct Verification Badges */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <V3VerificationBadge isVerified={!isUnclaimed} />
                  {affiliations.length > 0 && (
                    <span className="inline-flex items-center gap-1 bg-[#eaf5ff] text-[#0878D1] border border-[#D5E6F5] text-xs font-bold px-2.5 py-1 rounded-full">
                      <Building2 className="w-3.5 h-3.5" /> Hospital Affiliation Listed
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">
                  {profile.name}
                </h1>
                <p className="text-sm sm:text-base font-semibold text-slate-700 mt-1">
                  {profile.qualification || "Qualification: Information not yet provided"}
                </p>
                <p className="text-sm font-bold text-[#0878D1] mt-1">
                  {profile.designation || specialty}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#092B4C]">
                    <Building2 className="w-4 h-4 text-[#00A99D] shrink-0" /> {primaryHospital}
                  </span>
                  {profile.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" /> {profile.city}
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
                      <Calendar className="w-3.5 h-3.5 shrink-0" /> {profile.opdTimings}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right Action Cluster */}
            <div className="flex flex-col gap-2.5 w-full lg:w-72 shrink-0">
              {isUnclaimed ? (
                <>
                  <button
                    type="button"
                    onClick={() => setUnverifiedModalAction("Clinic Visit Booking")}
                    className="inline-flex items-center justify-center gap-2 bg-[#092B4C] hover:bg-[#0878D1] text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    Book Clinic Visit
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnverifiedModalAction("Video Consultation")}
                    className="inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    Video Consultation
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href={`/contact?doctor=${encodeURIComponent(profile.name)}&id=${encodeURIComponent(profile.id)}`}
                    className="inline-flex items-center justify-center gap-2 bg-[#092B4C] hover:bg-[#0878D1] text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {PHASE2_BOOKING_ENABLED ? "Book OPD Appointment" : "Book Clinic Visit"}
                  </Link>
                  <a
                    href="#consult-panel"
                    onClick={() => setConsultTab("online")}
                    className="inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition"
                  >
                    <Video className="w-4 h-4" />
                    {PHASE2_VIDEO_ENABLED ? "Consult Online (Video)" : "Video Consultation"}
                  </a>
                </>
              )}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSaved((s) => !s)}
                  className={`inline-flex items-center justify-center gap-1.5 border text-xs font-bold py-2.5 px-2 rounded-[10px] transition cursor-pointer ${
                    saved
                      ? "bg-rose-50 border-rose-200 text-rose-600"
                      : "bg-white hover:bg-slate-50 text-[#092B4C] border-[#D6E7F3]"
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${saved ? "fill-rose-500 text-rose-500" : "text-[#0878D1]"}`} />
                  {saved ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-[#092B4C] border border-[#D6E7F3] text-xs font-bold py-2.5 px-2 rounded-[10px] transition cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#0878D1]" /> {copied ? "Copied" : "Share"}
                </button>
                <a
                  href="#opd"
                  className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-[#092B4C] border border-[#D6E7F3] text-xs font-bold py-2.5 px-2 rounded-[10px] transition"
                >
                  <Clock className="w-3.5 h-3.5 text-[#0878D1]" /> OPD
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Single-Active-Tab Navigation (All 8 Tabs Always Visible) */}
        <div
          role="tablist"
          aria-label="Doctor profile sections"
          className="sticky top-0 z-20 bg-white/95 backdrop-blur border border-[#DCEAF5] rounded-2xl px-3 py-2.5 shadow-xs flex items-center gap-2 overflow-x-auto no-scrollbar"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                style={
                  isActive
                    ? { background: "linear-gradient(135deg, #0878D1, #005BA8)" }
                    : undefined
                }
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] text-xs sm:text-sm font-bold whitespace-nowrap transition shrink-0 cursor-pointer ${
                  isActive
                    ? "text-white shadow-sm"
                    : "bg-white text-[#092B4C] border border-[#DCEAF5] hover:bg-[#F0F8FF] hover:text-[#0878D1]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 3. 65% / 35% Split Body (Single Selected Tab + Persistent Consultation Sidebar) */}
        <div className="grid grid-cols-1 lg:grid-cols-[65fr_35fr] gap-6 items-start">
          {/* Left 65% Active Tab Content */}
          <div className="space-y-6 min-w-0">
            {/* Tab 1: Overview */}
            {activeTab === "overview" && (
              <section id="overview" className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)]">
              <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-3">
                <Info className="w-5 h-5 text-[#0878D1]" /> About {profile.name}
              </h2>
              <p className="text-[15px] text-[#102A43] leading-relaxed">
                {profile.about || "Professional introduction has not yet been provided for this profile."}
              </p>

              {/* 4 Overview Info Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5 mt-5">
                <div className="bg-[#EDF6FF] border border-[#CFE4F5] rounded-[14px] p-4 flex items-start gap-2.5 h-full">
                  <Stethoscope className="w-4 h-4 text-[#0878D1] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#52677D] uppercase">Specialty</div>
                    <div className="text-[13px] font-bold text-[#102A43] mt-1">{specialty}</div>
                  </div>
                </div>
                <div className="bg-[#EDF6FF] border border-[#CFE4F5] rounded-[14px] p-4 flex items-start gap-2.5 h-full">
                  <GraduationCap className="w-4 h-4 text-[#0878D1] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#52677D] uppercase">Qualifications</div>
                    <div className="text-[13px] font-bold text-[#102A43] mt-1">
                      {profile.qualification || "Not yet provided"}
                    </div>
                  </div>
                </div>
                <div className="bg-[#EDF6FF] border border-[#CFE4F5] rounded-[14px] p-4 flex items-start gap-2.5 h-full">
                  <Building2 className="w-4 h-4 text-[#0878D1] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#52677D] uppercase">Primary Hospital</div>
                    <div className="text-[13px] font-bold text-[#102A43] mt-1">{primaryHospital}</div>
                  </div>
                </div>
                <div className="bg-[#EDF6FF] border border-[#CFE4F5] rounded-[14px] p-4 flex items-start gap-2.5 h-full">
                  <Video className="w-4 h-4 text-[#0878D1] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#52677D] uppercase">Consultation Mode</div>
                    <div className="text-[13px] font-bold text-[#102A43] mt-1">
                      {PHASE2_VIDEO_ENABLED ? "In-Person OPD & Online" : "In-Person OPD (Online: Phase 2)"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Both Areas of Expertise & Key Information Always Visible */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
                <div className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-[14px] p-4 sm:p-5">
                  <h3 className="text-sm font-black text-[#092B4C] flex items-center gap-2 mb-3">
                    <Stethoscope className="w-4 h-4 text-[#00A99D]" /> Areas of Expertise
                  </h3>
                  {expertiseItems.length > 0 ? (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {expertiseItems.slice(0, 8).map((item) => (
                        <li key={item} className="flex items-start gap-1.5 text-xs font-medium text-[#102A43]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#00A99D] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#52677D] leading-relaxed">
                      Areas of expertise have not yet been provided.{" "}
                      {isUnclaimed && (
                        <Link href={`/claim?id=${encodeURIComponent(profile.id)}&type=doctor`} className="text-[#0878D1] font-bold hover:underline">
                          Claim profile to add &rarr;
                        </Link>
                      )}
                    </p>
                  )}
                </div>

                <div className="bg-[#EEF3FF] border border-[#D4DFFC] rounded-[14px] p-4 sm:p-5">
                  <h3 className="text-sm font-black text-[#092B4C] flex items-center gap-2 mb-3">
                    <FileText className="w-4 h-4 text-[#0878D1]" /> Key Information
                  </h3>
                  <dl className="space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 font-semibold flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#0878D1]" /> Hospital
                      </dt>
                      <dd className="font-bold text-[#092B4C] text-right">{primaryHospital}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 font-semibold flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#0878D1]" /> Location
                      </dt>
                      <dd className="font-bold text-[#092B4C] text-right">
                        {profile.city || "Not yet provided"}{profile.state ? `, ${profile.state}` : ""}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 font-semibold flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#0878D1]" /> Published OPD
                      </dt>
                      <dd className="font-bold text-[#092B4C] text-right">
                        {profile.opdTimings || "Not yet provided"}
                      </dd>
                    </div>
                    {profile.languages && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500 font-semibold flex items-center gap-1.5">
                          <Languages className="w-3.5 h-3.5 text-[#0878D1]" /> Languages
                        </dt>
                        <dd className="font-bold text-[#092B4C] text-right">{profile.languages}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 font-semibold">Consultation Fee</dt>
                      <dd className="font-bold text-[#092B4C] text-right">
                        {!isUnclaimed && profile.fee
                          ? <>&#8377;{profile.fee}</>
                          : <span className="text-amber-700">Unclaimed profile — Data not available</span>}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>
            )}

            {/* Tab 2: Qualifications & Medical Education */}
            {activeTab === "qualifications" && (
            <section id="qualifications" className="bg-white border border-[#DCEAF5] rounded-2xl p-5 sm:p-6 shadow-[0_3px_10px_rgba(9,43,76,0.05)]">
              <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-4">
                <GraduationCap className="w-5 h-5 text-[#0878D1]" /> Qualifications &amp; Medical Education
              </h2>
              {profile.qualification || profile.medicalCollege || profile.regNumber ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#F4F9FD] border border-[#DCEAF5] rounded-xl p-3.5">
                    <div className="text-[10px] font-bold text-[#52677D] uppercase">Medical Degrees</div>
                    <div className="font-bold text-[#102A43] mt-1">{profile.qualification || "Not yet provided"}</div>
                  </div>
                  <div className="bg-[#F4F9FD] border border-[#DCEAF5] rounded-xl p-3.5">
                    <div className="text-[10px] font-bold text-[#52677D] uppercase">Medical Registration</div>
                    <div className="font-bold text-[#102A43] mt-1">{profile.regNumber || "Awaiting doctor submission"}</div>
                  </div>
                  {profile.medicalCollege && (
                    <div className="bg-[#F4F9FD] border border-[#DCEAF5] rounded-xl p-3.5 sm:col-span-2">
                      <div className="text-[10px] font-bold text-[#52677D] uppercase">Institution</div>
                      <div className="font-bold text-[#102A43] mt-1">{profile.medicalCollege}</div>
                    </div>
                  )}
                </div>
              ) : (
                <EmptySectionState
                  icon={GraduationCap}
                  title="Qualifications & Medical Education"
                  message="Detailed qualification information has not yet been provided for this profile."
                  isUnclaimed={isUnclaimed}
                />
              )}
            </section>
            )}

            {/* Tab 3: Professional Experience */}
            {activeTab === "experience" && (
            <section id="experience" className="bg-white border border-[#DCEAF5] rounded-2xl p-5 sm:p-6 shadow-[0_3px_10px_rgba(9,43,76,0.05)]">
              <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-4">
                <Briefcase className="w-5 h-5 text-[#0878D1]" /> Professional Experience
              </h2>
              {profile.experience || experienceItems.length > 0 ? (
                <div className="space-y-3 text-sm text-[#102A43]">
                  {profile.experience && <p className="font-semibold text-[#092B4C]">{profile.experience}</p>}
                  {experienceItems.map((exp, idx) => (
                    <div key={idx} className="bg-[#F4F9FD] border border-[#DCEAF5] rounded-xl p-3 text-xs font-medium">
                      {exp}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptySectionState
                  icon={Briefcase}
                  title="Professional Experience"
                  message="Professional details not yet available. This doctor has not yet submitted detailed professional experience information."
                  isUnclaimed={isUnclaimed}
                />
              )}
            </section>
            )}

            {/* Tab 4: Expertise */}
            {activeTab === "expertise" && (
            <section id="expertise" className="bg-white border border-[#DCEAF5] rounded-2xl p-5 sm:p-6 shadow-[0_3px_10px_rgba(9,43,76,0.05)]">
              <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-4">
                <Stethoscope className="w-5 h-5 text-[#0878D1]" /> Clinical Expertise &amp; Special Interests
              </h2>
              {expertiseItems.length > 0 ? (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {expertiseItems.map((item) => (
                    <li key={item} className="flex items-center gap-2 bg-[#F4F9FD] border border-[#DCEAF5] rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#102A43]">
                      <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptySectionState
                  icon={Stethoscope}
                  title="Areas of Expertise"
                  message="Clinical expertise and special interests have not yet been provided."
                  isUnclaimed={isUnclaimed}
                />
              )}
            </section>
            )}

            {/* Tab 5: Hospitals & Clinics */}
            {activeTab === "hospitals" && (
            <section id="hospitals" className="bg-white border border-[#DCEAF5] rounded-2xl p-5 sm:p-6 shadow-[0_3px_10px_rgba(9,43,76,0.05)]">
              <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-4">
                <Building2 className="w-5 h-5 text-[#00A99D]" /> Hospitals &amp; Consultation Locations
              </h2>
              {affiliations.length > 0 ? (
                <div className="space-y-3">
                  {affiliations.map((aff: any, idx: number) => {
                    const hospMeta = V3_HOSPITALS.find((h) => h.slug === aff.entitySlug);
                    return (
                      <div
                        key={idx}
                        className="border border-[#DCEAF5] bg-[#F4F9FD] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          {hospMeta?.image && (
                            <img
                              src={hospMeta.image}
                              alt={aff.entityName}
                              className="w-20 h-14 rounded-lg object-cover border border-[#DCEAF5] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-black text-[#092B4C] text-sm truncate">{aff.entityName}</div>
                            {aff.role && <div className="text-xs font-semibold text-[#0878D1] mt-0.5">{aff.role}</div>}
                            {aff.opdDays && (
                              <div className="text-xs text-[#52677D] mt-1 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-[#00A99D] shrink-0" /> {aff.opdDays}
                              </div>
                            )}
                          </div>
                        </div>
                        {hospMeta ? (
                          <Link
                            href={`/v3/hospitals/${hospMeta.slug}`}
                            className="inline-flex items-center justify-center gap-1 bg-white hover:bg-[#F0F8FF] text-[#0878D1] border border-[#DCEAF5] text-xs font-bold px-4 py-2 rounded-lg shrink-0 transition"
                          >
                            View Hospital &rarr;
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center justify-center gap-1 bg-slate-100 text-slate-500 border border-[#DCEAF5] text-xs font-bold px-4 py-2 rounded-lg shrink-0 cursor-not-allowed"
                          >
                            Hospital Profile Coming Soon
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptySectionState
                  icon={Building2}
                  title="Hospitals & Clinics"
                  message="Hospital and clinic affiliations have not yet been listed on this profile."
                  isUnclaimed={isUnclaimed}
                />
              )}
            </section>
            )}

            {/* Tab 6: OPD Schedule */}
            {activeTab === "opd" && (
            <section id="opd-section" className="bg-white border border-[#DCEAF5] rounded-2xl p-5 sm:p-6 shadow-[0_3px_10px_rgba(9,43,76,0.05)]">
              <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-4">
                <Calendar className="w-5 h-5 text-[#0878D1]" /> OPD Schedule
              </h2>
              {profile.opdTimings ? (
                <div className="bg-[#E7F7EF] border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-black text-emerald-900 uppercase">Published OPD Schedule</div>
                    <div className="text-sm font-bold text-[#092B4C] mt-1">{profile.opdTimings}</div>
                  </div>
                  <Link
                    href={`/contact?doctor=${encodeURIComponent(profile.name)}&id=${encodeURIComponent(profile.id)}`}
                    className="inline-flex items-center justify-center gap-1.5 bg-[#092B4C] text-white text-xs font-bold px-4 py-2.5 rounded-lg shrink-0"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Send Inquiry via DEHAPA
                  </Link>
                </div>
              ) : (
                <EmptySectionState
                  icon={Calendar}
                  title="OPD Schedule"
                  message="OPD schedule has not yet been provided."
                  isUnclaimed={isUnclaimed}
                />
              )}
            </section>
            )}

            {/* Tab 7: Services */}
            {activeTab === "services" && (
            <section id="services" className="bg-white border border-[#DCEAF5] rounded-2xl p-5 sm:p-6 shadow-[0_3px_10px_rgba(9,43,76,0.05)]">
              <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-4">
                <ClipboardList className="w-5 h-5 text-[#0878D1]" /> Professional Services
              </h2>
              {serviceItems.length > 0 ? (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {serviceItems.map((svc) => (
                    <li key={svc} className="flex items-center gap-2 bg-[#F4F9FD] border border-[#DCEAF5] rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#102A43]">
                      <CheckCircle2 className="w-4 h-4 text-[#0878D1] shrink-0" />
                      <span>{svc}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptySectionState
                  icon={ClipboardList}
                  title="Professional Services"
                  message="Professional services have not yet been listed on this profile. Online appointment and video services are planned for Phase 2."
                  isUnclaimed={isUnclaimed}
                />
              )}
            </section>
            )}

            {/* Tab 8: Patient Reviews */}
            {activeTab === "reviews" && (
            <section id="reviews" className="bg-white border border-[#DCEAF5] rounded-2xl p-5 sm:p-6 shadow-[0_3px_10px_rgba(9,43,76,0.05)]">
              <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-4">
                <Star className="w-5 h-5 text-amber-500" /> Patient Reviews
              </h2>
              {reviewItems.length > 0 ? (
                <div className="space-y-3">
                  {reviewItems.map((rev, i) => (
                    <div key={i} className="bg-[#F4F9FD] border border-[#DCEAF5] rounded-xl p-4 text-xs">
                      <div className="font-bold text-[#092B4C]">{rev.author || "Verified Patient"}</div>
                      <p className="text-[#52677D] mt-1">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-[#F4F9FD] border border-dashed border-[#DCEAF5] rounded-xl p-5 flex items-center gap-3">
                  <Star className="w-5 h-5 text-slate-400 shrink-0" />
                  <p className="text-sm text-[#52677D]">
                    No patient reviews are available at present.
                  </p>
                </div>
              )}
            </section>
            )}

            {/* Single Prominent Claim & Verify Banner (ONLY on Individual Profile Pages) */}
            {isUnclaimed ? (
              <section
                id="claim-profile-banner"
                style={{ background: "linear-gradient(110deg, #092B4C, #075A91)" }}
                className="text-white rounded-2xl p-6 shadow-md"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1 bg-amber-300/20 text-[#f6df8d] text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-2">
                      <ShieldCheck className="w-3.5 h-3.5" /> For Healthcare Professionals
                    </span>
                    <h2 className="text-xl font-black text-white">Is This Your Professional Profile?</h2>
                    <p className="text-xs sm:text-sm text-slate-200 mt-1.5 leading-relaxed">
                      Claim your DEHAPA profile to update your qualifications, experience, expertise, hospital affiliations and consultation information.
                    </p>
                  </div>
                  <Link
                    href={`/claim?id=${encodeURIComponent(profile.id)}&type=doctor`}
                    className="inline-flex items-center justify-center gap-2 bg-[#FFC928] hover:bg-amber-300 text-[#092B4C] font-black text-xs sm:text-sm px-5 py-3 rounded-[10px] shadow-md shrink-0 transition"
                  >
                    Claim &amp; Verify My Profile <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </section>
            ) : (
              <section className="bg-white border border-[#DCE7F0] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  <strong className="text-[#092B4C]">Verified Profile Owner:</strong> Manage your details, OPD schedule, and hospitals in your Doctor Dashboard.
                </div>
                <Link
                  href="/portal/doctor/express"
                  className="inline-flex items-center gap-1.5 bg-[#092B4C] text-white text-xs font-bold px-4 py-2 rounded-xl"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Profile
                </Link>
              </section>
            )}
          </div>

          {/* Right 35% Consultation & Phase 1/2 Panel */}
          <aside id="consult-panel" className="space-y-5 lg:sticky lg:top-16 min-w-0">
            <div id="opd" className="bg-white border border-[#CDE3F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)]">
              <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-[#0878D1]" /> Consultation &amp; Availability
              </h2>

              <div className="grid grid-cols-2 gap-1.5 bg-[#F3F8FC] p-1 rounded-[10px] border border-[#DCEAF5] mb-4">
                <button
                  type="button"
                  onClick={() => setConsultTab("opd")}
                  className={`py-2 rounded-[8px] text-xs font-bold transition cursor-pointer ${
                    consultTab === "opd" ? "bg-[#092B4C] text-white" : "text-[#52677D] hover:text-[#092B4C]"
                  }`}
                >
                  In-Person OPD
                </button>
                <button
                  type="button"
                  onClick={() => setConsultTab("online")}
                  className={`py-2 rounded-[8px] text-xs font-bold transition cursor-pointer ${
                    consultTab === "online" ? "bg-[#0878D1] text-white" : "text-[#52677D] hover:text-[#092B4C]"
                  }`}
                >
                  Online Consult
                </button>
              </div>

              {consultTab === "opd" ? (
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="font-bold text-[#52677D] uppercase text-[10px]">Primary Location</div>
                    <div className="font-bold text-[#092B4C] text-sm mt-0.5">{primaryHospital}</div>
                  </div>
                  <div className="bg-[#EAF8F2] border border-[#B8E8D0] rounded-[12px] p-3">
                    <div className="font-bold text-[#52677D] uppercase text-[10px]">Published OPD Schedule</div>
                    <div className="font-semibold text-emerald-900 mt-1">
                      {profile.opdTimings || "OPD schedule has not yet been provided"}
                    </div>
                  </div>
                  <Link
                    href={`/contact?doctor=${encodeURIComponent(profile.name)}&id=${encodeURIComponent(profile.id)}`}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-xs py-3 px-4 rounded-[10px] transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {PHASE2_BOOKING_ENABLED ? "Book OPD Appointment" : "Send Inquiry via DEHAPA"}
                  </Link>
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <Link
                    href={`/contact?doctor=${encodeURIComponent(profile.name)}&mode=video`}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-xs py-3 px-4 rounded-[10px] transition"
                  >
                    <MessageSquare className="w-4 h-4" /> Send Inquiry via DEHAPA
                  </Link>
                </div>
              )}

              {/* Separate Soft-Lavender Phase 2 Consultation Card */}
              <div className="mt-4 bg-[#F1EEFF] border border-[#DDD5FF] rounded-[12px] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-black text-[#092B4C] text-xs flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-indigo-600" /> Online Consultation
                  </div>
                  <span className="bg-white text-indigo-700 border border-[#DDD5FF] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Coming in Phase 2
                  </span>
                </div>
                <p className="text-[11px] text-[#52677D] mt-1.5 leading-relaxed">
                  Video consultation and appointment scheduling will be introduced in a future phase.
                </p>
              </div>
            </div>

            <div className="bg-[#FFF8E8] border border-[#F4DEAC] rounded-[14px] p-4 text-xs text-[#092B4C] shadow-[0_4px_14px_rgba(9,43,76,0.05)]">
              <div className="font-black flex items-center gap-1.5 mb-1">
                <Info className="w-4 h-4 text-amber-600" /> Phase 1 Directory Notice
              </div>
              <p className="text-[#52677D] leading-relaxed">{PHASE1_BANNER_TEXT}</p>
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

      <V3UnverifiedModal
        open={Boolean(unverifiedModalAction)}
        onClose={() => setUnverifiedModalAction(null)}
        entityName={profile.name}
        entityType="doctor"
        entityId={profile.id}
        actionLabel={unverifiedModalAction || undefined}
        browseVerifiedHref={`/v3/doctors?verified=1&q=${encodeURIComponent(specialty)}`}
        browseVerifiedLabel={`Find Verified ${specialty} Doctors`}
      />
    </div>
  );
}
