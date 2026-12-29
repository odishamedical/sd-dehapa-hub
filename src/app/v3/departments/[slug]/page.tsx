"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutGrid,
  Stethoscope,
  Building2,
  Info,
  CheckCircle2,
  MessageSquare,
  Video,
  AlertCircle,
  ClipboardList,
  Search,
  MapPin,
} from "lucide-react";
import seedDoctors from "@/data/seed_doctors.json";
import {
  V3_DEPARTMENTS,
  V3_HOSPITALS,
  getDepartmentBySlug,
} from "@/data/v3Catalog";
import { fetchAllLiveDoctors, mergeHospitalDoctors } from "@/lib/v3FirestoreHospital";
import { PHASE1_BANNER_TEXT } from "@/lib/phaseFlags";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { V3DoctorCard } from "@/components/v3/V3DoctorCard";

export default function V3DepartmentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = React.use(params);
  const [activeTab, setActiveTab] = useState<"overview" | "doctors" | "hospitals" | "services">("overview");
  const [doctorQuery, setDoctorQuery] = useState("");
  const [liveDoctors, setLiveDoctors] = useState<any[]>([]);

  const department = getDepartmentBySlug(slug);

  useEffect(() => {
    let active = true;
    fetchAllLiveDoctors().then((docs) => {
      if (active && docs.length > 0) setLiveDoctors(docs);
    });
    return () => {
      active = false;
    };
  }, []);

  const allDoctors = useMemo(
    () => mergeHospitalDoctors(seedDoctors as any[], liveDoctors),
    [liveDoctors]
  );

  const deptDoctors = useMemo(() => {
    if (!department) return [];
    return allDoctors.filter((d) => {
      const sub = `${d.subCategory || ""} ${d.department || ""}`.toLowerCase();
      return department.match.some((m) => sub.includes(m));
    });
  }, [allDoctors, department]);

  const filteredDoctors = useMemo(() => {
    const q = doctorQuery.trim().toLowerCase();
    if (!q) return deptDoctors;
    return deptDoctors.filter((d) => {
      const hay = `${d.name || ""} ${d.qualification || ""} ${d.designation || ""} ${d.city || ""} ${d.clinicName || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [deptDoctors, doctorQuery]);

  const hospitalStats = useMemo(() => {
    return V3_HOSPITALS.map((h) => {
      const count = deptDoctors.filter((d) => Array.isArray(d.hospitalSlugs) && d.hospitalSlugs.includes(h.slug)).length;
      return { ...h, deptDocCount: count };
    }).filter((h) => h.deptDocCount > 0 || h.slug === "vimsar");
  }, [deptDoctors]);

  if (!department) {
    return (
      <div className="min-h-screen bg-[#F3F8FC]">
        <V3SubNav
          active="departments"
          breadcrumbs={[
            { label: "Departments", href: "/v3/departments" },
            { label: "Not Found" },
          ]}
        />
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-[#D6E7F3] rounded-2xl p-8 shadow-sm">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h1 className="text-xl font-black text-[#092B4C]">Department Not Found</h1>
            <p className="text-sm text-[#52677D] mt-2">
              Please explore all 33+ medical specialties in our Departments Directory.
            </p>
            <Link
              href="/v3/departments"
              className="mt-5 inline-flex items-center gap-2 bg-[#0878D1] text-white text-sm font-bold px-5 py-2.5 rounded-xl"
            >
              All Departments &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const relatedDepts = V3_DEPARTMENTS.filter((d) => d.slug !== department.slug).slice(0, 5);
  const heroPhoto = department.heroImage || department.image;

  const TABS = [
    { key: "overview" as const, label: "Overview", icon: Info },
    { key: "doctors" as const, label: `Doctors (${deptDoctors.length})`, icon: Stethoscope },
    { key: "hospitals" as const, label: `Hospitals (${hospitalStats.length})`, icon: Building2 },
    { key: "services" as const, label: "Services", icon: ClipboardList },
  ];

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav
        active="departments"
        breadcrumbs={[
          { label: "Departments", href: "/v3/departments" },
          { label: department.name },
        ]}
      />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 1. Soft-Gradient Department Header */}
        <section
          style={{ background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 55%, #D9F1F3 100%)" }}
          className="border border-[#C9E2F5] rounded-[16px] p-5 sm:p-7 shadow-[0_4px_14px_rgba(9,43,76,0.07)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row gap-5 items-start min-w-0 w-full">
              <div className="w-full sm:w-64 h-44 rounded-2xl overflow-hidden border border-[#C9E2F5] bg-white shrink-0 shadow-xs">
                <img src={heroPhoto} alt={department.name} className="w-full h-full object-cover" />
              </div>

              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 bg-white text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-3 py-1 rounded-full mb-2">
                  <LayoutGrid className="w-3.5 h-3.5" /> DEHAPA Medical Specialty
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">
                  {department.name}
                </h1>
                <p className="text-sm sm:text-[15px] text-[#52677D] mt-1.5 leading-relaxed">
                  {department.tagline}
                </p>

                <div className="mt-4 flex flex-wrap gap-2.5 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 bg-[#EDF6FF] border border-[#CFE4F5] text-[#092B4C] px-3 py-1.5 rounded-xl">
                    <Stethoscope className="w-4 h-4 text-[#0878D1]" /> {deptDoctors.length} Listed Specialists
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-[#EAF8F5] border border-[#BCE8DF] text-[#087A56] px-3 py-1.5 rounded-xl">
                    <Building2 className="w-4 h-4" /> {hospitalStats.length} Partner Hospitals + Clinics
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 w-full lg:w-72 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("doctors")}
                className="inline-flex items-center justify-center gap-2 bg-[#092B4C] hover:bg-[#0878D1] text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition cursor-pointer"
              >
                <Stethoscope className="w-4 h-4" /> Browse All Specialists
              </button>
              <Link
                href={`/contact?department=${encodeURIComponent(department.name)}`}
                className="inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition"
              >
                <MessageSquare className="w-4 h-4" /> Send Inquiry via DEHAPA
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Single-Active-Tab Bar */}
        <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-2 shadow-[0_4px_14px_rgba(9,43,76,0.05)] flex gap-2 overflow-x-auto no-scrollbar">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                style={isActive ? { background: "linear-gradient(135deg, #0878D1, #005BA8)" } : undefined}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                  isActive ? "text-white shadow-sm" : "bg-white text-[#092B4C] hover:bg-[#F3F8FC]"
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </section>

        {/* 3. 65% / 35% Desktop Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {activeTab === "overview" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-5">
                <div>
                  <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                    <Info className="w-5 h-5 text-[#0878D1]" /> About {department.name}
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[#52677D] mt-2 leading-relaxed">
                    {department.about}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-[14px] p-4">
                    <h3 className="font-black text-[#092B4C] text-sm mb-2.5">Key Services &amp; Care Areas</h3>
                    <ul className="space-y-2">
                      {department.services.map((s) => (
                        <li key={s} className="flex items-start gap-2 text-xs sm:text-sm font-semibold text-[#102A43]">
                          <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-[#EEF3FF] border border-[#D4DFFC] rounded-[14px] p-4">
                    <h3 className="font-black text-[#092B4C] text-sm mb-2.5">Directory Summary</h3>
                    <dl className="space-y-2.5 text-xs sm:text-sm">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52677D] font-semibold">Specialty</dt>
                        <dd className="font-bold text-[#092B4C] text-right">{department.name}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52677D] font-semibold">Listed Specialists</dt>
                        <dd className="font-bold text-[#092B4C] text-right">{deptDoctors.length} Doctors</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52677D] font-semibold">Care Settings</dt>
                        <dd className="font-bold text-[#092B4C] text-right">Hospitals &amp; Private Clinics</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {deptDoctors.length > 0 && (
                  <div className="pt-2 border-t border-[#EDF3F8]">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-base font-black text-[#092B4C]">
                        Featured {department.name} Specialists
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("doctors")}
                        className="text-xs font-bold text-[#0878D1] hover:underline cursor-pointer"
                      >
                        View All{" "}{deptDoctors.length}{" "}Doctors &rarr;
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {deptDoctors.slice(0, 4).map((docItem) => (
                        <V3DoctorCard key={docItem.id} docItem={docItem} />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeTab === "doctors" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-[#0878D1]" /> {department.name} Specialists ({filteredDoctors.length})
                  </h2>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={doctorQuery}
                    onChange={(e) => setDoctorQuery(e.target.value)}
                    placeholder="Filter by doctor name, qualification, clinic, or city..."
                    className="w-full pl-10 pr-3 py-2.5 text-sm border border-[#D6E7F3] rounded-xl focus:outline-none focus:border-[#0878D1]"
                  />
                </div>

                {filteredDoctors.length === 0 ? (
                  <div className="bg-[#FFF8EB] border border-amber-200/80 rounded-xl p-6 text-center">
                    <p className="text-sm font-bold text-[#092B4C]">
                      No specialists listed in {department.name} matching your filter yet.
                    </p>
                    <p className="text-xs text-[#52677D] mt-1">
                      Are you a {department.name} specialist? Join DEHAPA to appear in this directory.
                    </p>
                    <Link
                      href="/portal/doctor/express"
                      className="mt-3 inline-flex items-center gap-1.5 bg-[#092B4C] text-white text-xs font-bold px-4 py-2 rounded-lg"
                    >
                      Join as Specialist &rarr;
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredDoctors.map((docItem) => (
                      <V3DoctorCard key={docItem.id} docItem={docItem} />
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "hospitals" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#0878D1]" /> Partner Hospitals with {department.name}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {hospitalStats.map((h) => (
                    <div
                      key={h.slug}
                      className="bg-[#F8FBFE] border border-[#D6E7F3] rounded-[14px] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="aspect-video w-full bg-slate-100 overflow-hidden">
                          <img src={h.image} alt={h.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="p-4">
                          <h3 className="font-black text-[#092B4C] text-base">{h.name}</h3>
                          <p className="text-xs text-[#52677D] mt-1 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#00A99D] shrink-0" /> {h.district}, {h.state}
                          </p>
                          <span className="inline-block mt-2 bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-2.5 py-0.5 rounded-full">
                            {h.deptDocCount} Listed {department.name} Doctors
                          </span>
                        </div>
                      </div>
                      <div className="px-4 pb-4">
                        <Link
                          href={`/v3/hospitals/${h.slug}/departments/${department.slug}`}
                          className="inline-flex items-center justify-center w-full bg-[#092B4C] hover:bg-[#0878D1] text-white text-xs font-bold py-2.5 rounded-lg transition"
                        >
                          View {h.shortName} {department.name} &rarr;
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeTab === "services" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-[#0878D1]" /> Clinical Services &amp; Treatments
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {department.services.map((s) => (
                    <div key={s} className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-xl p-3.5 flex items-center gap-2.5 text-sm font-bold text-[#092B4C]">
                      <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0" /> {s}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar (35%) */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-4">
            <div className="bg-white border border-[#CDE3F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
              <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-[#0878D1]" /> Specialty Helpdesk
              </h2>

              <div className="bg-[#EAF8F2] border border-[#B8E8D0] rounded-xl p-3.5">
                <div className="text-xs font-black text-[#087A56] uppercase tracking-wider">In-Person &amp; Hospital OPD</div>
                <p className="text-xs text-[#102A43] mt-1 leading-relaxed">
                  Browse {deptDoctors.length} specialists across partner hospitals and private clinics in {department.name}.
                </p>
              </div>

              <Link
                href={`/contact?department=${encodeURIComponent(department.name)}`}
                className="inline-flex items-center justify-center gap-2 w-full bg-[#0878D1] hover:bg-sky-700 text-white text-sm font-bold py-3 px-4 rounded-[10px] transition"
              >
                <MessageSquare className="w-4 h-4" /> Send Inquiry via DEHAPA
              </Link>

              <div className="bg-[#F1EEFF] border border-[#DDD5FF] rounded-xl p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-black text-[#092B4C] text-xs">
                    <Video className="w-4 h-4 text-indigo-600" /> Online Consultation
                  </span>
                  <span className="bg-white text-indigo-700 border border-[#DDD5FF] text-[10px] font-black px-2 py-0.5 rounded-full">
                    Coming in Phase 2
                  </span>
                </div>
                <p className="text-xs text-[#52677D] mt-1.5 leading-relaxed">
                  Video consultations and instant slot booking will be enabled in Phase 2.
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-3">
              <h3 className="text-sm font-black text-[#092B4C]">Related Specialties</h3>
              <div className="space-y-2">
                {relatedDepts.map((rd) => (
                  <Link
                    key={rd.slug}
                    href={`/v3/departments/${rd.slug}`}
                    className="flex items-center justify-between gap-2 bg-[#F8FBFE] hover:bg-[#EAF4FF] border border-[#D6E7F3] rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#092B4C] transition"
                  >
                    <span>{rd.name}</span>
                    <span className="text-[#0878D1]">&rarr;</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-[#FFF8E8] border border-[#F4DEAC] rounded-[14px] p-4 text-xs text-amber-950 leading-relaxed">
              <div className="font-black flex items-center gap-1.5 mb-1">
                <AlertCircle className="w-4 h-4 text-amber-700" /> Phase 1 Directory Notice
              </div>
              {PHASE1_BANNER_TEXT}
            </div>
          </aside>
        </div>
      </main>

      <V3MobileBottomNav active="departments" />
    </div>
  );
}
