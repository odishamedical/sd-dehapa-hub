"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FlaskConical,
  MapPin,
  Clock,
  CheckCircle2,
  Building2,
  MessageSquare,
  ShieldCheck,
  AlertCircle,
  Calendar,
  Microscope,
  Info,
  ArrowLeft,
} from "lucide-react";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { V3VerificationBadge, V3UnverifiedModal } from "@/components/v3/V3VerificationModal";
import { PHASE1_BANNER_TEXT } from "@/lib/phaseFlags";

interface DiagnosticProfile {
  id: string;
  name: string;
  category: string;
  city: string;
  address: string;
  image: string;
  tests: string[];
  timings: string;
  hospitalSlug?: string;
  hospitalName?: string;
  description: string;
  equipment: string[];
  isClaimed?: boolean;
}

const PARTNER_PROFILES: Record<string, DiagnosticProfile> = {
  "vimsar-central-diagnostics": {
    id: "vimsar-central-diagnostics",
    name: "VIMSAR Central Diagnostic & Radiology Unit",
    category: "Hospital Diagnostic Unit",
    city: "Burla, Sambalpur",
    address: "VIMSAR Campus, Burla, Sambalpur, Odisha – 768017",
    image: "/vimsar/depts/dept_radiodiagnosis.jpg",
    tests: ["CT Scan", "MRI", "Digital X-Ray", "Ultrasound", "Central Pathology", "Biochemistry"],
    timings: "24×7 Emergency Lab & OPD Hours",
    hospitalSlug: "vimsar",
    hospitalName: "VIMSAR, Burla",
    description:
      "Serving Western Odisha as the central tertiary diagnostic backbone of Veer Surendra Sai Institute of Medical Sciences and Research (VIMSAR), Burla—supporting both emergency trauma imaging and routine OPD investigations.",
    equipment: ["Multi-Slice CT Scanner", "MRI Unit", "Digital Radiography (DR)", "High-Resolution Ultrasound", "Automated Biochemistry Analyzers"],
  },
  "kishori-mri-ct-diagnostics": {
    id: "kishori-mri-ct-diagnostics",
    name: "Kishori Global Advanced MRI, CT & Lab Center",
    category: "Radiology & Imaging",
    city: "Bargarh",
    address: "Kishori Global Hospital, Bargarh, Odisha – 768028",
    image: "/kishori/05_mri_ct_diagnostics_1100.jpg",
    tests: ["MRI Scan", "CT Scan", "2D Echo", "ECG", "Complete Blood Count", "HbA1c & Lipid Profile"],
    timings: "24×7 Diagnostic & Emergency Support",
    hospitalSlug: "kishori-global",
    hospitalName: "Kishori Global Hospital",
    description:
      "Modern multi-modality imaging and pathology unit inside Kishori Global Hospital, Bargarh—delivering rapid MRI, CT, cardiac echo, and clinical blood panels for Bargarh and neighboring districts.",
    equipment: ["1.5T MRI System", "Multi-Detector CT Scanner", "2D Echocardiography & Doppler", "12-Lead Digital ECG", "Automated Hematology & HbA1c Lab"],
  },
  "vimsar-pathology-biochem": {
    id: "vimsar-pathology-biochem",
    name: "VIMSAR Pathology, Microbiology & Biochemistry Labs",
    category: "Pathology & Blood",
    city: "Burla, Sambalpur",
    address: "VIMSAR Academic & Hospital Block, Burla, Odisha",
    image: "/vimsar/depts/dept_pathology.jpg",
    tests: ["Histopathology", "Culture & Sensitivity", "Liver & Kidney Function", "Thyroid Profile", "HbA1c"],
    timings: "Mon–Sat • Morning OPD Collection",
    hospitalSlug: "vimsar",
    hospitalName: "VIMSAR, Burla",
    description:
      "Academic and clinical laboratory division at VIMSAR, Burla—providing histopathology, microbiology culture & sensitivity, and comprehensive metabolic & endocrine blood panels.",
    equipment: ["Histopathology Processing Suite", "Microbiology Culture & Sensitivity", "Automated Clinical Chemistry", "Hormone & Thyroid Immunoassay"],
  },
};

function DiagnosticProfileInner({ slug }: { slug: string }) {
  const [activeTab, setActiveTab] = useState<"overview" | "tests" | "equipment" | "contact">("overview");
  const [profile, setProfile] = useState<DiagnosticProfile | null>(PARTNER_PROFILES[slug] || null);
  const [loading, setLoading] = useState(!PARTNER_PROFILES[slug]);
  const [unverifiedModalAction, setUnverifiedModalAction] = useState<string | null>(null);

  useEffect(() => {
    if (PARTNER_PROFILES[slug]) return;
    let active = true;
    (async () => {
      try {
        const { doc, getDoc } = await import("firebase/firestore");
        const { db } = await import("@/lib/firebase");
        const snap = await getDoc(doc(db, "directory", slug));
        if (!active) return;
        if (snap.exists()) {
          const data: any = snap.data();
          setProfile({
            id: snap.id,
            name: data.name || "Diagnostic Center",
            category: data.category || "Pathology & Blood",
            city: data.city || "Odisha",
            address: data.address || `${data.city || "Odisha"}, India`,
            image: data.image || "/vimsar/depts/dept_biochemistry.jpg",
            tests: Array.isArray(data.services) && data.services.length > 0 ? data.services : ["Blood Tests", "Urine & Biochemistry", "Preventive Health Checkup"],
            timings: data.opdTimings || "Morning & Evening Hours",
            description: data.bio || data.about || "Verified diagnostic and pathology center listed on the DEHAPA Healthcare Directory.",
            equipment: Array.isArray(data.facilities) ? data.facilities : [],
            isClaimed: Boolean(data.claimedBy || data.isClaimed),
          });
        }
      } catch {
        // fallback cleanly
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F8FC] pb-20">
        <V3SubNav active="diagnostics" breadcrumbs={[{ label: "Diagnostics", href: "/v3/diagnostics" }, { label: "Loading..." }]} />
        <div className="max-w-[1280px] mx-auto px-4 py-12 text-center text-[#52677D] font-bold">Loading Diagnostic Center Profile...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F3F8FC] pb-20">
        <V3SubNav active="diagnostics" breadcrumbs={[{ label: "Diagnostics", href: "/v3/diagnostics" }, { label: "Not Found" }]} />
        <div className="max-w-xl mx-auto px-4 py-16 text-center bg-white border border-[#D6E7F3] rounded-[16px] mt-8 shadow-sm">
          <FlaskConical className="w-10 h-10 text-[#0878D1] mx-auto mb-3" />
          <h1 className="text-xl font-black text-[#092B4C]">Diagnostic Center Not Found</h1>
          <p className="text-sm text-[#52677D] mt-2">This diagnostic profile is not available or may have moved.</p>
          <Link href="/v3/diagnostics" className="inline-flex items-center gap-1.5 mt-5 bg-[#092B4C] text-white text-sm font-bold px-5 py-2.5 rounded-[10px]">
            <ArrowLeft className="w-4 h-4" /> Back to Diagnostics Directory
          </Link>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: Info },
    { id: "tests", label: "Tests & Packages", icon: FlaskConical },
    { id: "equipment", label: "Equipment & Facilities", icon: Microscope },
    { id: "contact", label: "Timings & Contact", icon: Calendar },
  ] as const;

  return (
    <div className="min-h-screen bg-[#F3F8FC] pb-20 lg:pb-12">
      <V3SubNav
        active="diagnostics"
        breadcrumbs={[
          { label: "Diagnostics", href: "/v3/diagnostics" },
          { label: profile.name },
        ]}
      />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Header Card */}
        <section
          style={{
            background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 55%, #D9F1F3 100%)",
            boxShadow: "0 4px 14px rgba(9,43,76,0.07)",
          }}
          className="rounded-[16px] border border-[#C9E2F5] p-5 sm:p-7 flex flex-col md:flex-row gap-6 items-start md:items-center"
        >
          <div className="w-full md:w-64 h-44 rounded-[14px] overflow-hidden border border-[#C9E2F5] bg-slate-100 shrink-0">
            <img src={profile.image} alt={profile.name} className="w-full h-full object-cover" />
          </div>

          <div className="flex-1 space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 bg-[#EAF4FF] border border-[#CFE4F5] text-[#0878D1] text-xs font-extrabold px-3 py-1 rounded-full">
                <FlaskConical className="w-3.5 h-3.5" /> {profile.category}
              </span>
              <V3VerificationBadge isVerified={Boolean(profile.isClaimed)} />
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">
              {profile.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#52677D] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0878D1]" /> {profile.address}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#087A56]">
                <Clock className="w-4 h-4" /> {profile.timings}
              </span>
            </div>

            {profile.hospitalSlug && profile.hospitalName && (
              <div className="pt-1">
                <Link
                  href={`/v3/hospitals/${profile.hospitalSlug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0878D1] hover:underline"
                >
                  <Building2 className="w-3.5 h-3.5" /> Affiliated Hospital: {profile.hospitalName} &rarr;
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Single-Active-Tab Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                style={active ? { background: "linear-gradient(135deg, #0878D1, #005BA8)" } : undefined}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] text-xs sm:text-sm font-bold whitespace-nowrap transition border ${
                  active
                    ? "text-white border-transparent shadow-sm"
                    : "bg-white text-[#092B4C] border-[#D6E7F3] hover:bg-sky-50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* 68% Main / 32% Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            {activeTab === "overview" && (
              <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 space-y-5" style={{ boxShadow: "0 4px 14px rgba(9,43,76,0.07)" }}>
                <div>
                  <h2 className="text-lg font-black text-[#092B4C] mb-2">About This Diagnostic Center</h2>
                  <p className="text-sm sm:text-[15px] text-[#52677D] leading-relaxed">{profile.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-[14px] p-4">
                    <h3 className="text-sm font-black text-[#092B4C] mb-2.5">Key Investigations Available</h3>
                    <ul className="space-y-1.5">
                      {profile.tests.map((test) => (
                        <li key={test} className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#102A43]">
                          <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0" /> {test}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-[#EEF3FF] border border-[#D4DFFC] rounded-[14px] p-4 space-y-2">
                    <h3 className="text-sm font-black text-[#092B4C] mb-1">Center Summary</h3>
                    <p className="text-xs sm:text-sm text-[#52677D]"><strong className="text-[#092B4C]">Category:</strong> {profile.category}</p>
                    <p className="text-xs sm:text-sm text-[#52677D]"><strong className="text-[#092B4C]">City:</strong> {profile.city}</p>
                    <p className="text-xs sm:text-sm text-[#52677D]"><strong className="text-[#092B4C]">Timings:</strong> {profile.timings}</p>
                    {profile.hospitalName && (
                      <p className="text-xs sm:text-sm text-[#52677D]"><strong className="text-[#092B4C]">Campus:</strong> {profile.hospitalName}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "tests" && (
              <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 space-y-4" style={{ boxShadow: "0 4px 14px rgba(9,43,76,0.07)" }}>
                <h2 className="text-lg font-black text-[#092B4C]">Tests &amp; Diagnostic Services</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {profile.tests.map((test) => (
                    <div key={test} className="bg-[#EDF6FF] border border-[#CFE4F5] rounded-[12px] p-3.5 flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0878D1] shrink-0" />
                      <span className="text-sm font-bold text-[#092B4C]">{test}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "equipment" && (
              <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 space-y-4" style={{ boxShadow: "0 4px 14px rgba(9,43,76,0.07)" }}>
                <h2 className="text-lg font-black text-[#092B4C]">Equipment &amp; Lab Infrastructure</h2>
                {profile.equipment.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {profile.equipment.map((eq) => (
                      <div key={eq} className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-[12px] p-3.5 flex items-center gap-2.5">
                        <Microscope className="w-4 h-4 text-[#00A99D] shrink-0" />
                        <span className="text-sm font-bold text-[#092B4C]">{eq}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[#FFF8E8] border border-[#F4DEAC] rounded-[12px] p-4 text-sm text-amber-950">
                    Detailed equipment specifications have not yet been submitted for this center.
                  </div>
                )}
              </div>
            )}

            {activeTab === "contact" && (
              <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 space-y-3" style={{ boxShadow: "0 4px 14px rgba(9,43,76,0.07)" }}>
                <h2 className="text-lg font-black text-[#092B4C]">Timings &amp; Location</h2>
                <p className="text-sm text-[#52677D]"><strong className="text-[#092B4C]">Address:</strong> {profile.address}</p>
                <p className="text-sm text-[#52677D]"><strong className="text-[#092B4C]">Published Hours:</strong> {profile.timings}</p>
                <div className="pt-2">
                  <Link
                    href={`/contact?diagnostic=${encodeURIComponent(profile.name)}`}
                    className="inline-flex items-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-sm px-5 py-2.5 rounded-[10px] transition"
                  >
                    <MessageSquare className="w-4 h-4" /> Send Inquiry via DEHAPA
                  </Link>
                </div>
              </div>
            )}

            {/* Claim Banner */}
            {!profile.isClaimed && (
              <div style={{ background: "linear-gradient(110deg, #092B4C, #075A91)" }} className="rounded-[14px] p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white">Do You Manage This Diagnostic Center?</h3>
                  <p className="text-xs sm:text-sm text-slate-200 mt-1">
                    Claim this profile on DEHAPA to update your test menu, NABL accreditation, equipment list, and timings.
                  </p>
                </div>
                <Link
                  href="/portal/lab"
                  className="inline-flex items-center justify-center bg-[#FFC928] hover:bg-amber-300 text-[#092B4C] font-black text-sm px-5 py-2.5 rounded-[10px] shrink-0 transition"
                >
                  Claim &amp; Verify Center &rarr;
                </Link>
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-[#CDE3F3] rounded-[14px] p-5 space-y-4" style={{ boxShadow: "0 4px 14px rgba(9,43,76,0.07)" }}>
              <h3 className="text-base font-black text-[#092B4C]">Diagnostic Desk &amp; Availability</h3>

              <div className="bg-[#EAF8F2] border border-[#B8E8D0] rounded-[12px] p-4 space-y-2">
                <div className="text-xs font-black uppercase tracking-wider text-[#087A56]">Walk-In &amp; Lab Desk</div>
                <div className="text-sm font-bold text-[#092B4C]">{profile.timings}</div>
                <p className="text-xs text-[#52677D]">{profile.address}</p>
                {profile.isClaimed ? (
                  <Link
                    href={`/contact?diagnostic=${encodeURIComponent(profile.name)}`}
                    className="mt-2 w-full inline-flex items-center justify-center gap-1.5 bg-[#0878D1] hover:bg-sky-700 text-white text-sm font-bold py-2.5 px-4 rounded-[10px] transition"
                  >
                    <MessageSquare className="w-4 h-4" /> Book Diagnostic Test
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setUnverifiedModalAction("Diagnostic Test Booking")}
                    className="mt-2 w-full inline-flex items-center justify-center gap-1.5 bg-[#0878D1] hover:bg-sky-700 text-white text-sm font-bold py-2.5 px-4 rounded-[10px] transition cursor-pointer"
                  >
                    <FlaskConical className="w-4 h-4" /> Book Diagnostic Test
                  </button>
                )}
              </div>

              <div className="bg-[#F1EEFF] border border-[#DDD5FF] rounded-[12px] p-4 space-y-1">
                <div className="text-xs font-black uppercase tracking-wider text-indigo-800">Home Sample Collection</div>
                <div className="text-xs font-bold text-indigo-950">Planned for Phase 2</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Online slot booking and doorstep sample pickup will be introduced in Phase 2.
                </p>
              </div>
            </div>

            <div className="bg-[#FFF8E8] border border-[#F4DEAC] rounded-[14px] p-4 text-xs text-amber-950 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-black">Phase 1 Directory Notice: </span>
                {PHASE1_BANNER_TEXT}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <V3MobileBottomNav active="home" />

      <V3UnverifiedModal
        open={Boolean(unverifiedModalAction)}
        onClose={() => setUnverifiedModalAction(null)}
        entityName={profile.name}
        entityType="lab"
        entityId={profile.id}
        actionLabel={unverifiedModalAction || undefined}
        browseVerifiedHref="/v3/diagnostics"
        browseVerifiedLabel="Browse All Diagnostic Centers"
      />
    </div>
  );
}

export default function V3DiagnosticDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FC]" />}>
      <DiagnosticProfileInner slug={slug} />
    </Suspense>
  );
}
