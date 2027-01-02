"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Stethoscope,
  Calendar,
  Info,
  CheckCircle2,
  MessageSquare,
  Video,
  AlertCircle,
  ClipboardList,
  MapPin,
} from "lucide-react";
import {
  V3_DEPARTMENTS,
  V3Hospital,
  getHospitalBySlug,
  getDepartmentBySlug,
  getDoctorsForHospital,
} from "@/data/v3Catalog";
import { fetchLiveHospitalAndDoctors, mergeHospitalDoctors } from "@/lib/v3FirestoreHospital";
import {
  PublicBatchEHospital,
  fetchPublishedBatchEHospitals,
  mapBatchEHospitalToV3,
} from "@/lib/v3PublicHospitalClient";
import { PHASE1_BANNER_TEXT } from "@/lib/phaseFlags";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { V3DoctorCard } from "@/components/v3/V3DoctorCard";

export default function V3HospitalDepartmentDetailPage({
  params,
}: {
  params: Promise<{ slug: string; dept: string }>;
}) {
  const { slug, dept } = React.use(params);
  const [activeTab, setActiveTab] = useState<"overview" | "doctors" | "services" | "opd">("overview");

  const staticHospital = getHospitalBySlug(slug);
  const [liveHospital, setLiveHospital] = useState<V3Hospital | null>(null);
  const [batchEHospital, setBatchEHospital] = useState<PublicBatchEHospital | null>(null);
  const [liveDoctors, setLiveDoctors] = useState<any[]>([]);
  const [loadingLive, setLoadingLive] = useState(!staticHospital);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchLiveHospitalAndDoctors(slug, staticHospital?.name),
      fetchPublishedBatchEHospitals(),
    ]).then(([{ liveHospital: lh, liveDoctors: ld }, batchList]) => {
      if (!active) return;
      const matchedBatch = batchList.find((h) => h.slug === slug || h.id === slug) || null;
      if (matchedBatch) setBatchEHospital(matchedBatch);
      if (lh) setLiveHospital(lh);
      if (ld.length > 0) setLiveDoctors(ld);
      setLoadingLive(false);
    });
    return () => {
      active = false;
    };
  }, [slug, staticHospital?.name]);

  const hospital = staticHospital || (batchEHospital ? mapBatchEHospitalToV3(batchEHospital) : null) || liveHospital;
  const matchedBatchDept = batchEHospital?.departments.find((d) => d.slug === dept || d.id === dept) || null;
  const department =
    getDepartmentBySlug(dept) ||
    (matchedBatchDept
      ? {
          slug: matchedBatchDept.slug,
          name: matchedBatchDept.name,
          shortDesc: matchedBatchDept.services.join(", ") || `Approved ${matchedBatchDept.name} department`,
          about: `${matchedBatchDept.name} at ${batchEHospital?.name}${matchedBatchDept.headDoctorName ? ` — Headed by ${matchedBatchDept.headDoctorName}` : ""}.`,
          services: matchedBatchDept.services.length ? matchedBatchDept.services : ["Specialist OPD", "Diagnostics & Consultation"],
          image: "/vimsar/depts/dept_general_medicine.jpg",
          match: [matchedBatchDept.name.toLowerCase()],
        }
      : null);

  const deptDoctors = useMemo(() => {
    if (!hospital || !department) return [];
    if (matchedBatchDept) {
      return matchedBatchDept.doctors.map((d) => ({
        id: d.doctorProviderId,
        name: d.doctorName,
        designation: d.roleTitle,
        department: matchedBatchDept.name,
        subCategory: matchedBatchDept.name,
        opdTimings:
          d.schedules.map((s) => `${s.days.join("/")} ${s.startTime}-${s.endTime} (${s.roomNo})`).join(" • ") ||
          "OPD Schedule Approved",
        verified: true,
      }));
    }
    const allDocs = mergeHospitalDoctors(getDoctorsForHospital(slug), liveDoctors);
    return allDocs.filter((d) => {
      const sub = `${d.subCategory || ""} ${d.department || ""}`.toLowerCase();
      return department.match.some((m) => sub.includes(m));
    });
  }, [hospital, department, matchedBatchDept, slug, liveDoctors]);

  if (loadingLive && !hospital) {
    return (
      <div className="min-h-screen bg-[#F3F8FC]">
        <V3SubNav active="hospitals" breadcrumbs={[{ label: "Hospitals", href: "/v3/hospitals" }, { label: "Loading..." }]} />
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
          <div className="bg-white border border-[#D6E7F3] rounded-[16px] p-8 animate-pulse h-44" />
          <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-8 animate-pulse h-64" />
        </div>
      </div>
    );
  }

  if (!hospital || !department) {
    return (
      <div className="min-h-screen bg-[#F3F8FC]">
        <V3SubNav
          active="hospitals"
          breadcrumbs={[
            { label: "Hospitals", href: "/v3/hospitals" },
            { label: hospital?.name || "Hospital", href: hospital ? `/v3/hospitals/${hospital.slug}` : "/v3/hospitals" },
            { label: "Department Not Found" },
          ]}
        />
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-[#D6E7F3] rounded-2xl p-8 shadow-sm">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h1 className="text-xl font-black text-[#092B4C]">Hospital Department Not Found</h1>
            <p className="text-sm text-[#52677D] mt-2">
              Please return to the Hospital Profile to browse available departments.
            </p>
            <Link
              href={hospital ? `/v3/hospitals/${hospital.slug}` : "/v3/hospitals"}
              className="mt-5 inline-flex items-center gap-2 bg-[#0878D1] text-white text-sm font-bold px-5 py-2.5 rounded-xl"
            >
              Back to Hospital &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const relatedDepts = V3_DEPARTMENTS.filter((d) => d.slug !== department.slug).slice(0, 5);
  const TABS = [
    { key: "overview" as const, label: "Overview", icon: Info },
    { key: "doctors" as const, label: `Doctors (${deptDoctors.length})`, icon: Stethoscope },
    { key: "services" as const, label: "Services", icon: ClipboardList },
    { key: "opd" as const, label: "OPD Information", icon: Calendar },
  ];

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav
        active="hospitals"
        breadcrumbs={[
          { label: "Hospitals", href: "/v3/hospitals" },
          { label: hospital.shortName, href: `/v3/hospitals/${hospital.slug}` },
          { label: "Departments", href: `/v3/hospitals/${hospital.slug}?tab=departments` },
          { label: department.name },
        ]}
      />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 1. Hospital -> Department Header Card (Designer 1 style) */}
        <section
          style={{ background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 55%, #D9F1F3 100%)" }}
          className="border border-[#C9E2F5] rounded-[16px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] grid grid-cols-1 lg:grid-cols-12 gap-5 items-center"
        >
          <div className="lg:col-span-3">
            <img
              src={hospital.image}
              alt={hospital.name}
              className="w-full h-36 sm:h-40 object-cover rounded-xl border border-[#C9E2F5]"
            />
          </div>
          <div className="lg:col-span-5">
            <span className="inline-block bg-[#EAF8F2] text-[#087A56] border border-[#B8E8D0] text-xs font-bold px-2.5 py-0.5 rounded-full mb-2">
              {hospital.shortName} &bull; {hospital.type}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">
              {department.name} Department
            </h1>
            <p className="text-sm text-[#52677D] mt-2 leading-relaxed">{department.tagline}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
              <span className="bg-[#EDF6FF] border border-[#CFE4F5] text-[#092B4C] px-3 py-1 rounded-full">
                {deptDoctors.length} Listed Specialists
              </span>
            </div>
          </div>
          <div className="lg:col-span-4 flex justify-center">
            <img
              src="/v3/hospital-opd-consult-hero.jpg"
              alt={`${department.name} OPD Consultation`}
              className="w-full max-w-sm h-40 object-cover rounded-xl mix-blend-multiply"
            />
          </div>
        </section>

        {/* 2. Single-Active-Tab Bar */}
        <div
          role="tablist"
          className="sticky top-0 z-20 bg-white/95 backdrop-blur border border-[#D6E7F3] rounded-2xl px-3 py-2.5 shadow-xs flex items-center gap-2 overflow-x-auto no-scrollbar"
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
                style={isActive ? { background: "linear-gradient(135deg, #0878D1, #005BA8)" } : undefined}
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

        {/* 3. 65% / 35% Split */}
        <div className="grid grid-cols-1 lg:grid-cols-[65fr_35fr] gap-6 items-start">
          <div className="space-y-6 min-w-0">
            {activeTab === "overview" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-5">
                <div className="flex flex-col sm:flex-row gap-4 items-start justify-between">
                  <div>
                    <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-2">
                      <Info className="w-5 h-5 text-[#0878D1]" /> About the Department
                    </h2>
                    <p className="text-[15px] text-[#102A43] leading-relaxed">{department.about}</p>
                  </div>
                  <img
                    src={department.image}
                    alt={department.name}
                    className="w-full sm:w-44 h-28 object-cover rounded-xl border border-[#D6E7F3] shrink-0"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-[14px] p-4">
                    <h3 className="text-sm font-black text-[#092B4C] mb-2.5">Key Services &amp; Care Areas</h3>
                    <ul className="space-y-2">
                      {department.services.map((s) => (
                        <li key={s} className="flex items-start gap-2 text-xs font-semibold text-[#102A43]">
                          <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0 mt-0.5" /> {s}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-[#EEF3FF] border border-[#D4DFFC] rounded-[14px] p-4">
                    <h3 className="text-sm font-black text-[#092B4C] mb-2.5">Hospital &amp; OPD Summary</h3>
                    <dl className="space-y-2 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52677D] font-semibold">Hospital</dt>
                        <dd className="font-bold text-[#092B4C] text-right">{hospital.name}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52677D] font-semibold">Location</dt>
                        <dd className="font-bold text-[#092B4C] text-right">{hospital.city}, {hospital.state}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52677D] font-semibold">Listed Specialists</dt>
                        <dd className="font-bold text-[#092B4C] text-right">{deptDoctors.length} Doctors</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Doctors in this Department */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-black text-[#092B4C]">
                      Our Doctors ({deptDoctors.length}) &ndash; {department.name}
                    </h3>
                    <Link
                      href={`/v3/doctors?q=${encodeURIComponent(department.name)}`}
                      className="text-xs font-bold text-[#0878D1] hover:underline"
                    >
                      View All Doctors &rarr;
                    </Link>
                  </div>
                  {deptDoctors.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {deptDoctors.slice(0, 6).map((docItem) => (
                        <V3DoctorCard key={docItem.id} docItem={docItem} />
                      ))}
                    </div>
                  ) : (
                    <div className="bg-[#FFF8E8] border border-[#F4DEAC] rounded-xl p-4 text-xs text-[#52677D]">
                      Doctor listings for {department.name} at {hospital.shortName} are currently being updated.
                    </div>
                  )}
                </div>
              </section>
            )}

            {activeTab === "doctors" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-[#0878D1]" /> {department.name} Specialists at {hospital.shortName} ({deptDoctors.length})
                </h2>
                {deptDoctors.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {deptDoctors.map((docItem) => (
                      <V3DoctorCard key={docItem.id} docItem={docItem} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#52677D]">No specialists listed yet in this department.</p>
                )}
              </section>
            )}

            {activeTab === "services" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-[#0878D1]" /> Department Services
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {department.services.map((s) => (
                    <li key={s} className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-xl p-3.5 flex items-center gap-2 text-xs font-bold text-[#092B4C]">
                      <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0" /> {s}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {activeTab === "opd" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#0878D1]" /> OPD Schedule &amp; Inquiry
                </h2>
                <div className="bg-[#EAF8F2] border border-[#B8E8D0] rounded-xl p-4 text-sm">
                  <div className="font-bold text-[#092B4C]">{hospital.name}</div>
                  <p className="text-xs text-[#52677D] mt-1">{hospital.address}</p>
                </div>
                <Link
                  href={`/contact?hospital=${encodeURIComponent(hospital.name)}&dept=${encodeURIComponent(department.name)}`}
                  className="inline-flex items-center gap-2 bg-[#0878D1] text-white text-sm font-bold px-5 py-3 rounded-[10px]"
                >
                  <MessageSquare className="w-4 h-4" /> Send Department Inquiry via DEHAPA
                </Link>
              </section>
            )}
          </div>

          {/* Right 35% Sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-16 min-w-0">
            <div className="bg-white border border-[#CDE3F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
              <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#0878D1]" /> Department Contact
              </h2>
              <div className="text-xs text-[#52677D] flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#00A99D] shrink-0 mt-0.5" />
                <span>{hospital.address}</span>
              </div>
              <Link
                href={`/contact?hospital=${encodeURIComponent(hospital.name)}&dept=${encodeURIComponent(department.name)}`}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-xs py-3 px-4 rounded-[10px] transition"
              >
                <MessageSquare className="w-4 h-4" /> Send Inquiry via DEHAPA
              </Link>
              <div className="bg-[#F1EEFF] border border-[#DDD5FF] rounded-[12px] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-black text-[#092B4C] text-xs flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-indigo-600" /> Future Services
                  </div>
                  <span className="bg-white text-indigo-700 border border-[#DDD5FF] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Coming in Phase 2
                  </span>
                </div>
                <p className="text-[11px] text-[#52677D] mt-1.5 leading-relaxed">
                  Online OPD booking, video consultation, and follow-up tracking will launch in Phase 2.
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.05)]">
              <h3 className="text-sm font-black text-[#092B4C] mb-3">Related Departments</h3>
              <div className="space-y-2">
                {relatedDepts.map((rd) => (
                  <Link
                    key={rd.slug}
                    href={`/v3/hospitals/${hospital.slug}/departments/${rd.slug}`}
                    className="flex items-center justify-between text-xs font-bold text-[#092B4C] hover:text-[#0878D1] bg-[#F3F8FC] hover:bg-[#EAF4FF] px-3 py-2 rounded-lg transition"
                  >
                    <span>{rd.name}</span>
                    <span>&rarr;</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-[#FFF8E8] border border-[#F4DEAC] rounded-[14px] p-4 text-xs text-[#092B4C]">
              <div className="font-black flex items-center gap-1.5 mb-1">
                <Info className="w-4 h-4 text-amber-600" /> Phase 1 Directory Notice
              </div>
              <p className="text-[#52677D] leading-relaxed">{PHASE1_BANNER_TEXT}</p>
            </div>
          </aside>
        </div>
      </main>

      <V3MobileBottomNav active="hospitals" />
    </div>
  );
}
