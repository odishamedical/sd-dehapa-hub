"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  MapPin,
  BedDouble,
  Stethoscope,
  LayoutGrid,
  Info,
  ShieldCheck,
  MessageSquare,
  Search,
  CheckCircle2,
  AlertCircle,
  Video,
  ArrowRight,
  Calendar,
} from "lucide-react";
import { V3_DEPARTMENTS, V3Hospital, getHospitalBySlug, getDoctorsForHospital } from "@/data/v3Catalog";
import { fetchLiveHospitalAndDoctors, mergeHospitalDoctors } from "@/lib/v3FirestoreHospital";
import {
  PublicBatchEHospital,
  fetchPublishedBatchEHospitals,
  mapBatchEHospitalToV3,
} from "@/lib/v3PublicHospitalClient";
import { PHASE1_BANNER_TEXT } from "@/lib/phaseFlags";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { V3DoctorCard } from "@/components/v3/V3DoctorCard";
import { V3VerificationBadge, V3UnverifiedModal } from "@/components/v3/V3VerificationModal";

function HospitalProfileInner({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "departments" ? "departments" : "overview";
  const [activeTab, setActiveTab] = useState<"overview" | "departments" | "doctors" | "facilities" | "contact">(initialTab);
  const [deptQuery, setDeptQuery] = useState("");
  const [doctorQuery, setDoctorQuery] = useState("");
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>("all");
  const [showAllLeaders, setShowAllLeaders] = useState(false);
  const [unverifiedModalAction, setUnverifiedModalAction] = useState<string | null>(null);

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
  const batchEDoctors = useMemo(() => {
    if (!batchEHospital) return [];
    const list: any[] = [];
    for (const dept of batchEHospital.departments) {
      for (const docAff of dept.doctors) {
        const schedText = docAff.schedules
          .map((s) => `${s.days.join("/")} ${s.startTime}-${s.endTime} (${s.roomNo})`)
          .join(" • ");
        list.push({
          id: docAff.doctorProviderId,
          name: docAff.doctorName,
          designation: docAff.roleTitle,
          department: dept.name,
          subCategory: dept.name,
          opdTimings: schedText || "By Appointment",
          verified: true,
        });
      }
    }
    return list;
  }, [batchEHospital]);

  const doctors = useMemo(
    () => mergeHospitalDoctors(getDoctorsForHospital(slug), [...batchEDoctors, ...liveDoctors]),
    [slug, batchEDoctors, liveDoctors]
  );

  const deptListWithCounts = useMemo(() => {
    if (batchEHospital && !staticHospital) {
      return batchEHospital.departments.map((d) => ({
        slug: d.slug,
        name: d.name,
        shortDesc: d.services.join(", ") || `Approved ${d.name} department`,
        image: "/vimsar/depts/dept_general_medicine.jpg",
        match: [d.name.toLowerCase()],
        count: d.doctors.length,
        isSelectedByHospital: true,
      }));
    }
    const listedDepts = (hospital?.departments || []).map((x) => x.toLowerCase());
    return V3_DEPARTMENTS.map((dept) => {
      const count = doctors.filter((d) => {
        const sub = `${d.subCategory || ""} ${d.department || ""}`.toLowerCase();
        return dept.match.some((m) => sub.includes(m));
      }).length;
      const isSelectedByHospital = listedDepts.some(
        (ld) => ld === dept.slug || ld === dept.name.toLowerCase() || dept.match.some((m) => ld.includes(m))
      );
      return { ...dept, count, isSelectedByHospital };
    }).filter((d) => d.count > 0 || d.isSelectedByHospital || slug === "vimsar");
  }, [batchEHospital, staticHospital, doctors, hospital?.departments, slug]);

  const filteredDepts = useMemo(() => {
    const q = deptQuery.trim().toLowerCase();
    if (!q) return deptListWithCounts;
    return deptListWithCounts.filter((d) => d.name.toLowerCase().includes(q));
  }, [deptListWithCounts, deptQuery]);

  const doctorsByDepartment = useMemo(() => {
    const q = doctorQuery.trim().toLowerCase();
    const matchingDocs = doctors.filter((d) => {
      if (!q) return true;
      const hay = `${d.name || ""} ${d.qualification || ""} ${d.designation || ""} ${d.subCategory || ""} ${d.department || ""}`.toLowerCase();
      return hay.includes(q);
    });

    const groups: { slug: string; name: string; docs: any[] }[] = [];
    const assignedIds = new Set<string>();

    for (const dept of V3_DEPARTMENTS) {
      const deptDocs = matchingDocs.filter((d) => {
        const sub = `${d.subCategory || ""} ${d.department || ""}`.toLowerCase();
        return dept.match.some((m) => sub.includes(m));
      });
      if (deptDocs.length > 0) {
        deptDocs.forEach((d) => assignedIds.add(d.id));
        groups.push({ slug: dept.slug, name: dept.name, docs: deptDocs });
      }
    }

    const otherDocs = matchingDocs.filter((d) => !assignedIds.has(d.id));
    if (otherDocs.length > 0) {
      groups.push({ slug: "other", name: "Other Specialists", docs: otherDocs });
    }

    return { matchingDocs, groups };
  }, [doctors, doctorQuery]);

  if (loadingLive && !hospital) {
    return (
      <div className="min-h-screen bg-[#F3F8FC]">
        <V3SubNav active="hospitals" breadcrumbs={[{ label: "Hospitals", href: "/v3/hospitals" }, { label: "Loading..." }]} />
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
          <div className="bg-white border border-[#D6E7F3] rounded-[16px] p-8 animate-pulse h-48" />
          <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-8 animate-pulse h-64" />
        </div>
      </div>
    );
  }

  if (!hospital) {
    return (
      <div className="min-h-screen bg-[#F3F8FC]">
        <V3SubNav active="hospitals" breadcrumbs={[{ label: "Hospitals", href: "/v3/hospitals" }, { label: "Not Found" }]} />
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-[#D6E7F3] rounded-2xl p-8 shadow-sm">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h1 className="text-xl font-black text-[#092B4C]">Hospital Profile Not Found</h1>
            <p className="text-sm text-[#52677D] mt-2">
              We could not find a hospital matching this URL. Explore all partner hospitals in our directory.
            </p>
            <Link href="/v3/hospitals" className="mt-5 inline-flex items-center gap-2 bg-[#0878D1] text-white text-sm font-bold px-5 py-2.5 rounded-xl">
              Explore All Hospitals &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const TABS = [
    { key: "overview" as const, label: "Overview", icon: Info },
    { key: "departments" as const, label: `Departments (${deptListWithCounts.length})`, icon: LayoutGrid },
    { key: "doctors" as const, label: `Doctors (${doctors.length})`, icon: Stethoscope },
    { key: "facilities" as const, label: "Facilities", icon: BedDouble },
    { key: "contact" as const, label: "OPD & Contact", icon: Calendar },
  ];

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav
        active="hospitals"
        breadcrumbs={[
          { label: "Hospitals", href: "/v3/hospitals" },
          { label: hospital.name },
        ]}
      />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 1. Soft-Gradient Hospital Header */}
        <section
          style={{ background: "linear-gradient(115deg, #FFFFFF 0%, #EAF5FF 55%, #D9F1F3 100%)" }}
          className="border border-[#C9E2F5] rounded-[16px] p-5 sm:p-7 shadow-[0_4px_14px_rgba(9,43,76,0.07)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row gap-5 items-start min-w-0 w-full">
              <div className="w-full sm:w-64 h-44 rounded-2xl overflow-hidden border border-[#C9E2F5] bg-white shrink-0 shadow-xs">
                <img src={hospital.image} alt={hospital.name} className="w-full h-full object-cover" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-flex items-center gap-1 bg-white text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-2.5 py-1 rounded-full">
                    <Building2 className="w-3.5 h-3.5" /> {hospital.type}
                  </span>
                  <V3VerificationBadge isVerified={Boolean((hospital as any).verified)} />
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-[#092B4C] leading-tight">{hospital.name}</h1>
                <p className="text-sm text-[#52677D] mt-1.5 flex items-start gap-1.5">
                  <MapPin className="w-4 h-4 text-[#00A99D] shrink-0 mt-0.5" />
                  <span>{hospital.address}</span>
                </p>

                <div className="mt-4 flex flex-wrap gap-2.5 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 bg-[#EDF6FF] border border-[#CFE4F5] text-[#092B4C] px-3 py-1.5 rounded-xl">
                    <BedDouble className="w-4 h-4 text-[#0878D1]" /> {hospital.beds}
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-[#EAF8F5] border border-[#BCE8DF] text-[#087A56] px-3 py-1.5 rounded-xl">
                    <LayoutGrid className="w-4 h-4" /> {hospital.deptCountLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-[#EEF3FF] border border-[#D4DFFC] text-[#092B4C] px-3 py-1.5 rounded-xl">
                    <Stethoscope className="w-4 h-4 text-[#0878D1]" /> {doctors.length} Listed Doctors
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 w-full lg:w-72 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("departments")}
                className="inline-flex items-center justify-center gap-2 bg-[#092B4C] hover:bg-[#0878D1] text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition cursor-pointer"
              >
                <LayoutGrid className="w-4 h-4" /> Browse Departments
              </button>
              {(hospital as any).verified ? (
                <Link
                  href={`/contact?hospital=${encodeURIComponent(hospital.name)}`}
                  className="inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition"
                >
                  <MessageSquare className="w-4 h-4" /> Book OPD / Send Inquiry
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setUnverifiedModalAction("Hospital OPD Booking")}
                  className="inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-sm px-5 py-3 rounded-[10px] shadow-sm transition cursor-pointer"
                >
                  <Calendar className="w-4 h-4" /> Book OPD / Visit
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 2. Single-Active-Tab Bar */}
        <div
          role="tablist"
          aria-label="Hospital sections"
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

        {/* 3. 65% / 35% Split Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[65fr_35fr] gap-6 items-start">
          <div className="space-y-6 min-w-0">
            {activeTab === "overview" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-5">
                <div>
                  <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2 mb-3">
                    <Info className="w-5 h-5 text-[#0878D1]" /> About {hospital.name}
                  </h2>
                  <p className="text-[15px] text-[#102A43] leading-relaxed">{hospital.about}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-[14px] p-4">
                    <h3 className="text-sm font-black text-[#092B4C] mb-2.5">Key Highlights</h3>
                    <ul className="space-y-2">
                      {hospital.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2 text-xs font-semibold text-[#102A43]">
                          <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0" /> {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-[#EEF3FF] border border-[#D4DFFC] rounded-[14px] p-4">
                    <h3 className="text-sm font-black text-[#092B4C] mb-2.5">Institutional Summary</h3>
                    <dl className="space-y-2 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52677D] font-semibold">Category</dt>
                        <dd className="font-bold text-[#092B4C] text-right">{hospital.type}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52677D] font-semibold">District</dt>
                        <dd className="font-bold text-[#092B4C] text-right">{hospital.district}, {hospital.state}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52677D] font-semibold">Capacity</dt>
                        <dd className="font-bold text-[#092B4C] text-right">{hospital.beds}</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Institutional Leadership / Key Personnel */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#0878D1]" /> Institutional Leadership &amp; Key Personnel
                    </h3>
                  </div>
                  {hospital.leadership && hospital.leadership.length > 0 ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {(showAllLeaders ? hospital.leadership : hospital.leadership.slice(0, 4)).map((leader) => {
                          const cardInner = (
                            <div className="h-full bg-[#F8FBFE] border border-[#D6E7F3] hover:border-[#0878D1] rounded-[14px] p-4 flex items-start gap-3.5 transition shadow-[0_2px_8px_rgba(9,43,76,0.04)]">
                              {leader.photo ? (
                                <img
                                  src={leader.photo}
                                  alt={leader.name}
                                  className="w-[84px] h-[104px] rounded-xl object-cover object-top border border-[#CFE4F5] shrink-0 bg-white"
                                />
                              ) : (
                                <div className="w-[84px] h-[104px] rounded-xl bg-[#092B4C] text-white font-black text-lg flex items-center justify-center shrink-0">
                                  {leader.name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <span className="inline-block bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-[11px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                                  {leader.role}
                                </span>
                                <div className="font-black text-[#092B4C] text-[15px] mt-1.5 leading-snug">
                                  {leader.name}
                                </div>
                                <div className="text-xs text-[#52677D] mt-1 leading-relaxed">
                                  {leader.creds}
                                </div>
                                {leader.doctorId && (
                                  <span className="inline-block text-[11px] font-bold text-[#0878D1] mt-2">
                                    View Profile &rarr;
                                  </span>
                                )}
                              </div>
                            </div>
                          );

                          return leader.doctorId ? (
                            <Link key={leader.role + leader.name} href={`/v3/doctors/${leader.doctorId}`} className="block">
                              {cardInner}
                            </Link>
                          ) : (
                            <div key={leader.role + leader.name}>{cardInner}</div>
                          );
                        })}
                      </div>
                      {hospital.leadership.length > 4 && (
                        <div className="flex justify-center pt-1">
                          <button
                            type="button"
                            onClick={() => setShowAllLeaders((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 bg-[#EAF4FF] hover:bg-sky-100 text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                          >
                            {showAllLeaders
                              ? "Show Fewer Key Personnel"
                              : `Show All ${hospital.leadership.length} Key Personnel`}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#FFF8E8] border border-[#F4DEAC] rounded-xl p-4 text-xs text-amber-900">
                      Institutional leadership details have not yet been submitted. Hospital administrators can claim this profile to add key leadership.
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-black text-[#092B4C]">Top Departments at {hospital.shortName}</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("departments")}
                      className="text-xs font-bold text-[#0878D1] hover:underline cursor-pointer"
                    >
                      All{" "}{deptListWithCounts.length}{" "}Departments &rarr;
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {deptListWithCounts.slice(0, 8).map((dept) => (
                      <Link
                        key={dept.slug}
                        href={`/v3/hospitals/${hospital.slug}/departments/${dept.slug}`}
                        className="bg-[#F3F8FC] border border-[#D6E7F3] hover:border-[#0878D1] rounded-xl overflow-hidden transition group text-center flex flex-col"
                      >
                        <img src={dept.image} alt={dept.name} className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300" />
                        <div className="p-3 flex-1 flex flex-col items-center justify-center gap-1.5">
                          <div className="font-bold text-[#092B4C] text-[13px] leading-snug line-clamp-2">{dept.name}</div>
                          <span className="bg-[#EAF4FF] text-[#0878D1] text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                            {dept.count} Doctors
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {doctors.length > 0 && (
                  <div className="pt-3 border-t border-[#EDF3F8]">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-base font-black text-[#092B4C]">
                        Featured Doctors at {hospital.shortName}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("doctors")}
                        className="text-xs font-bold text-[#0878D1] hover:underline cursor-pointer"
                      >
                        View All{" "}{doctors.length}{" "}Doctors &rarr;
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {doctors.slice(0, 4).map((docItem) => (
                        <V3DoctorCard key={docItem.id} docItem={docItem} />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeTab === "departments" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                    <LayoutGrid className="w-5 h-5 text-[#0878D1]" /> Hospital Departments
                  </h2>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={deptQuery}
                      onChange={(e) => setDeptQuery(e.target.value)}
                      placeholder="Search department..."
                      className="w-full pl-9 pr-3 py-2 text-xs border border-[#D6E7F3] rounded-xl focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {filteredDepts.map((dept) => (
                    <Link
                      key={dept.slug}
                      href={`/v3/hospitals/${hospital.slug}/departments/${dept.slug}`}
                      className="bg-[#F3F8FC] border border-[#D6E7F3] hover:border-[#0878D1] rounded-[14px] overflow-hidden transition group flex flex-col justify-between"
                    >
                      <img src={dept.image} alt={dept.name} className="w-full h-32 object-cover group-hover:scale-105 transition-transform duration-300" />
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="font-black text-[#092B4C] text-sm group-hover:text-[#0878D1] transition-colors">
                            {dept.name}
                          </div>
                          <span className="inline-block mt-1.5 bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-2.5 py-0.5 rounded-full">
                            {dept.count} Doctors
                          </span>
                        </div>
                        <span className="inline-flex items-center justify-center w-full bg-[#092B4C] group-hover:bg-[#0878D1] text-white text-xs font-bold py-2 rounded-lg transition">
                          View Department &rarr;
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {activeTab === "doctors" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                      <Stethoscope className="w-5 h-5 text-[#0878D1]" /> Doctors at {hospital.shortName} ({doctorsByDepartment.matchingDocs.length})
                    </h2>
                    <p className="text-xs text-[#52677D] mt-0.5">
                      Browse department-wise or search by doctor name and qualification.
                    </p>
                  </div>
                  <Link href={`/v3/doctors?q=${encodeURIComponent(hospital.shortName)}`} className="text-xs font-bold text-[#0878D1] hover:underline">
                    Open in Doctors Directory &rarr;
                  </Link>
                </div>

                {/* Search + Department Filter Bar */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={doctorQuery}
                      onChange={(e) => setDoctorQuery(e.target.value)}
                      placeholder="Search doctor name, qualification, or specialty..."
                      className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm border border-[#D6E7F3] rounded-xl focus:outline-none focus:border-[#0878D1]"
                    />
                  </div>
                  <select
                    value={selectedDeptFilter}
                    onChange={(e) => setSelectedDeptFilter(e.target.value)}
                    aria-label="Filter doctors by department"
                    className="sm:w-64 px-3 py-2.5 text-xs sm:text-sm font-semibold text-[#092B4C] bg-[#F8FBFE] border border-[#D6E7F3] rounded-xl focus:outline-none focus:border-[#0878D1]"
                  >
                    <option value="all">All Departments ({doctorsByDepartment.matchingDocs.length})</option>
                    {doctorsByDepartment.groups.map((g) => (
                      <option key={g.slug} value={g.slug}>
                        {g.name} ({g.docs.length})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Department Filter Pills */}
                <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedDeptFilter("all")}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                      selectedDeptFilter === "all"
                        ? "bg-[#0878D1] text-white border-[#0878D1]"
                        : "bg-[#F8FBFE] text-[#092B4C] border-[#D6E7F3] hover:border-[#0878D1]"
                    }`}
                  >
                    All ({doctorsByDepartment.matchingDocs.length})
                  </button>
                  {doctorsByDepartment.groups.map((g) => (
                    <button
                      key={g.slug}
                      type="button"
                      onClick={() => setSelectedDeptFilter(g.slug)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                        selectedDeptFilter === g.slug
                          ? "bg-[#0878D1] text-white border-[#0878D1]"
                          : "bg-[#F8FBFE] text-[#092B4C] border-[#D6E7F3] hover:border-[#0878D1]"
                      }`}
                    >
                      {g.name} ({g.docs.length})
                    </button>
                  ))}
                </div>

                {/* Department-Wise Grouped Doctor Cards */}
                {doctorsByDepartment.groups.length === 0 ? (
                  <div className="bg-[#F8FBFE] border border-[#D6E7F3] rounded-xl p-8 text-center">
                    <p className="text-sm font-bold text-[#092B4C]">No matching doctors found</p>
                    <p className="text-xs text-[#52677D] mt-1">Try clearing your search or selecting All Departments.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {doctorsByDepartment.groups
                      .filter((g) => selectedDeptFilter === "all" || g.slug === selectedDeptFilter)
                      .map((g) => (
                        <div key={g.slug} className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EDF3F8]">
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-black text-[#092B4C]">{g.name}</h3>
                              <span className="bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-2.5 py-0.5 rounded-full">
                                {g.docs.length} Doctors
                              </span>
                            </div>
                            {g.slug !== "other" && (
                              <Link
                                href={`/v3/hospitals/${hospital.slug}/departments/${g.slug}`}
                                className="text-xs font-bold text-[#0878D1] hover:underline"
                              >
                                Open Department Page &rarr;
                              </Link>
                            )}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {g.docs.map((docItem) => (
                              <V3DoctorCard key={docItem.id} docItem={docItem} />
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "facilities" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                  <BedDouble className="w-5 h-5 text-[#0878D1]" /> Clinical Facilities &amp; Services
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hospital.highlights.map((f) => (
                    <div key={f} className="bg-[#EAF8F5] border border-[#BCE8DF] rounded-xl p-3.5 flex items-center gap-2.5 text-sm font-bold text-[#092B4C]">
                      <CheckCircle2 className="w-4 h-4 text-[#00A99D] shrink-0" /> {f}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeTab === "contact" && (
              <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
                <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#0878D1]" /> OPD &amp; Institutional Contact
                </h2>
                <div className="bg-[#EAF8F2] border border-[#B8E8D0] rounded-xl p-4 text-sm">
                  <div className="font-bold text-[#092B4C]">Address</div>
                  <p className="text-[#52677D] mt-1">{hospital.address}</p>
                </div>
                <Link
                  href={`/contact?hospital=${encodeURIComponent(hospital.name)}`}
                  className="inline-flex items-center gap-2 bg-[#0878D1] text-white text-sm font-bold px-5 py-3 rounded-[10px]"
                >
                  <MessageSquare className="w-4 h-4" /> Send Inquiry via DEHAPA Helpdesk
                </Link>
              </section>
            )}

            {/* Single Prominent Claim Banner (ONLY on Individual Hospital Profile Page) */}
            <section
              style={{ background: "linear-gradient(110deg, #092B4C, #075A91)" }}
              className="text-white rounded-[14px] p-6 shadow-md"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1 bg-amber-300/20 text-[#f6df8d] text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-2">
                    <ShieldCheck className="w-3.5 h-3.5" /> For Hospital Administrators
                  </span>
                  <h2 className="text-xl font-black text-white">Represent {hospital.shortName}?</h2>
                  <p className="text-xs sm:text-sm text-slate-200 mt-1.5 leading-relaxed">
                    Claim this hospital profile to verify departments, attach specialist doctors, and update OPD schedules.
                  </p>
                </div>
                <Link
                  href={`/claim?id=${encodeURIComponent(hospital.slug)}&type=hospital`}
                  className="inline-flex items-center justify-center gap-2 bg-[#FFC928] hover:bg-amber-300 text-[#092B4C] font-black text-xs sm:text-sm px-5 py-3 rounded-[10px] shadow-md shrink-0 transition"
                >
                  Claim Hospital Profile <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </section>
          </div>

          {/* Right 35% Sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-16 min-w-0">
            <div className="bg-white border border-[#CDE3F3] rounded-[14px] p-5 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
              <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0878D1]" /> Hospital Helpdesk &amp; OPD
              </h2>
              <div className="bg-[#EAF8F2] border border-[#B8E8D0] rounded-[12px] p-3.5 text-xs">
                <div className="font-bold text-[#52677D] uppercase">Phase 1 Directory Listing</div>
                <div className="font-semibold text-emerald-900 mt-1">
                  Browse {deptListWithCounts.length} departments &amp; {doctors.length} specialists affiliated with {hospital.shortName}.
                </div>
              </div>
              <Link
                href={`/contact?hospital=${encodeURIComponent(hospital.name)}`}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-sky-700 text-white font-bold text-xs py-3 px-4 rounded-[10px] transition"
              >
                <MessageSquare className="w-4 h-4" /> Send Inquiry via DEHAPA
              </Link>
              <div className="bg-[#F1EEFF] border border-[#DDD5FF] rounded-[12px] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-black text-[#092B4C] text-xs flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-indigo-600" /> OPD Appointment Booking
                  </div>
                  <span className="bg-white text-indigo-700 border border-[#DDD5FF] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Coming in Phase 2
                  </span>
                </div>
                <p className="text-[11px] text-[#52677D] mt-1.5 leading-relaxed">
                  Online OPD slot booking and hospital teleconsultation will launch in Phase 2.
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
      </main>

      <V3MobileBottomNav active="hospitals" />

      <V3UnverifiedModal
        open={Boolean(unverifiedModalAction)}
        onClose={() => setUnverifiedModalAction(null)}
        entityName={hospital.name}
        entityType="hospital"
        entityId={hospital.slug}
        actionLabel={unverifiedModalAction || undefined}
        browseVerifiedHref="/v3/doctors?verified=1"
        browseVerifiedLabel="Browse Verified Doctors & Hospitals"
      />
    </div>
  );
}

export default function V3HospitalProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = React.use(params);
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FC]" />}>
      <HospitalProfileInner slug={slug} />
    </Suspense>
  );
}
