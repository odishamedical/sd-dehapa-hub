"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  MapPin,
  Search,
  Stethoscope,
  CalendarClock,
  ShieldCheck,
  Video,
  MessageSquare,
  Clock,
  BookOpen,
} from "lucide-react";
import V2Header from "@/components/v2/V2Header";
import GlobalFooter from "@/components/GlobalFooter";
import type { InstitutionProfile } from "@/data/institutions";

interface DirectoryMember {
  id: string;
  name: string;
  subtitle?: string;
  department?: string;
  qualification?: string;
  memberRole?: string;
  batchYear?: string;
  location?: string;
  currentHospital?: string;
  image?: string;
  opdSchedule?: string;
  opdTimings?: string;
  role?: string;
  verified?: boolean;
  experience?: string;
  searchableString?: string;
}

interface Props {
  institution: InstitutionProfile;
  members: DirectoryMember[];
}

const ROLE_TABS = [
  { key: "all", label: "All Members" },
  { key: "faculty", label: "Present Faculty" },
  { key: "alumni", label: "Alumni Specialists" },
  { key: "pg", label: "PG Residents" },
  { key: "ug", label: "MBBS Scholars" },
];

function getMemberPhoto(member: DirectoryMember): string | null {
  const raw = (member.profileImage || member.image || "").trim();
  if (!raw) return null;
  if (raw === "/images/doctor.png" || raw.includes("images.unsplash.com")) return null;
  return raw;
}

function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(prof\.?|dr\.?|mr\.?|mrs\.?|ms\.?|shri)\s+/gi, "")
    .replace(/\(dr\.?\)\s*/gi, "")
    .replace(/^(prof\.?|dr\.?)\s+/gi, "")
    .trim();
  const parts = cleaned.split(/[\s.]+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function InstitutionDirectoryView({ institution, members }: Props) {
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [photoOnly, setPhotoOnly] = useState<boolean>(false);
  const [expandedDepts, setExpandedDepts] = useState<Record<string, boolean>>({});

  const availableDepts = useMemo(() => {
    const set = new Set<string>(institution.departments);
    members.forEach((m) => {
      if (m.department) set.add(m.department);
    });
    return Array.from(set).sort();
  }, [institution.departments, members]);

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (photoOnly && !getMemberPhoto(m)) return false;
      const role = (m.memberRole || "faculty").toLowerCase();
      if (roleFilter !== "all" && role !== roleFilter) return false;
      const dept = (m.department || m.subtitle || "").toLowerCase();
      if (deptFilter !== "all" && dept !== deptFilter.toLowerCase()) return false;
      if (q) {
        const hay = (
          m.searchableString ||
          `${m.name} ${m.department || ""} ${m.qualification || ""} ${m.location || ""} ${m.batchYear || ""}`
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [members, roleFilter, deptFilter, query, photoOnly]);

  const groupedDepartments = useMemo(() => {
    const map = new Map<string, DirectoryMember[]>();
    filteredMembers.forEach((m) => {
      const dept = (m.department || m.subtitle || "General & Specialty").trim();
      if (!map.has(dept)) map.set(dept, []);
      map.get(dept)!.push(m);
    });
    const groups = Array.from(map.entries()).map(([dept, list]) => {
      const sorted = [...list].sort((a, b) => {
        const pa = getMemberPhoto(a) ? 1 : 0;
        const pb = getMemberPhoto(b) ? 1 : 0;
        if (pa !== pb) return pb - pa;
        const va = a.verified ? 1 : 0;
        const vb = b.verified ? 1 : 0;
        if (va !== vb) return vb - va;
        return a.name.localeCompare(b.name);
      });
      const photoCount = sorted.filter((m) => Boolean(getMemberPhoto(m))).length;
      return { dept, members: sorted, photoCount };
    });
    return groups.sort((a, b) => {
      if (a.photoCount > 0 && b.photoCount === 0) return -1;
      if (a.photoCount === 0 && b.photoCount > 0) return 1;
      return a.dept.localeCompare(b.dept);
    });
  }, [filteredMembers]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      <V2Header />

      {/* Hospital Hero — Unified Kishori Global Style */}
      <section className="pt-20 md:pt-24 bg-[#0a2540] text-white border-b-4 border-[#d4af37]">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <span className="inline-block bg-[#0f766e] text-white text-xs font-bold tracking-wider uppercase px-3 py-1 rounded-full mb-3">
              {institution.badgeText || `${institution.established} • ${institution.bedCapacity}`}
            </span>
            <h1 className="text-3xl md:text-4xl font-black text-white leading-tight">
              {institution.fullName}
            </h1>
            <p className="text-slate-200 mt-2 text-base">
              {institution.location} &bull;{" "}
              <span className="text-[#f6df8d] font-semibold">{institution.affiliation}</span>
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <a
                href="#doctors"
                className="inline-flex items-center gap-2 bg-[#0f766e] hover:bg-teal-600 text-white font-bold px-5 py-3 rounded-xl transition"
              >
                <Video className="w-4 h-4" /> See Faculty &amp; Specialists ({members.length})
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
                src={institution.heroImage || "/vimsar/vimsar_hero_building.jpg"}
                alt={institution.fullName}
                className="w-full h-60 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 pb-16">
        {/* Institutional Leadership — Unified 3-Card Row */}
        {institution.leadership && institution.leadership.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 md:px-8 py-10">
            <h2 className="text-2xl font-black text-[#0a2540] mb-5 flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-[#0f766e]" /> Hospital Leadership
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {institution.leadership.map((l) => (
                <div
                  key={l.name}
                  className="bg-white border border-slate-200 border-t-4 border-t-[#0f766e] rounded-2xl p-5 shadow-sm"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <img
                      src={l.photo}
                      alt={l.name}
                      className="w-16 h-16 rounded-xl object-cover object-top border border-slate-300 bg-slate-100 shrink-0"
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
        )}

        {/* Facilities & Clinical Units — Unified 4-Column Grid */}
        {institution.facilities && institution.facilities.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 md:px-8 py-6">
            <h2 className="text-2xl font-black text-[#0a2540] mb-5 flex items-center gap-2">
              <Building2 className="w-6 h-6 text-[#0f766e]" /> Facilities &amp; Clinical Units
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {institution.facilities.map((f) => (
                <div key={f.title} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                  <img src={f.image} alt={f.title} className="w-full h-36 object-cover" />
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
        )}

        {/* Specialist Doctors & Faculty Roster */}
        <section id="doctors" className="max-w-7xl mx-auto px-4 md:px-8 py-10">
          <h2 className="text-2xl font-black text-[#0a2540] mb-2 flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-[#0f766e]" /> Specialist Doctors &amp; Faculty ({filteredMembers.length})
          </h2>
          <p className="text-sm text-slate-700 mb-6">
            Browse verified faculty, alumni specialists, and residents. Book online consultations or inquire via DehaPa Helpdesk. Personal doctor phone numbers are kept private.
          </p>

          {/* Interactive Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {ROLE_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setRoleFilter(tab.key)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      roleFilter === tab.key
                        ? "bg-[#0a2540] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPhotoOnly((prev) => !prev)}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  photoOnly
                    ? "bg-[#0f766e] border-[#0f766e] text-white"
                    : "bg-teal-50 border-teal-200 text-[#0f766e] hover:bg-teal-100"
                }`}
              >
                {photoOnly ? "✓ With Photo & Profile Only" : "Show With Photo Only"}
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-3">
              <div className="md:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search doctor name, specialty, batch year, or city..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
              >
                <option value="all">All Departments</option>
                {availableDepts.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredMembers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
              <p className="text-base font-semibold text-slate-700">
                No matching profiles found for {institution.shortName}.
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Try clearing your search filter or switching tabs above.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {groupedDepartments.map(({ dept, members: deptMembers }) => {
                const isAutoExpanded = query.trim().length > 0 || deptFilter !== "all";
                const isExpanded = isAutoExpanded || Boolean(expandedDepts[dept]);
                const visibleMembers = isExpanded ? deptMembers : deptMembers.slice(0, 3);
                const remaining = deptMembers.length - visibleMembers.length;

                return (
                  <div key={dept} className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-lg font-black text-[#0a2540]">{dept}</h3>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-[#0f766e] border border-teal-200">
                          {deptMembers.length} {deptMembers.length === 1 ? "Doctor" : "Doctors"}
                        </span>
                      </div>
                      {!isAutoExpanded && deptMembers.length > 3 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDepts((prev) => ({ ...prev, [dept]: !prev[dept] }))
                          }
                          className="text-xs font-bold text-[#0f766e] hover:text-[#0a2540] transition cursor-pointer"
                        >
                          {isExpanded ? "Show Less ↑" : `View All ${deptMembers.length} →`}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {visibleMembers.map((member) => {
                        const photoUrl = getMemberPhoto(member);
                        return (
                          <div
                            key={member.id}
                            className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex gap-3 items-start"
                          >
                            {photoUrl ? (
                              <img
                                src={photoUrl}
                                alt={member.name}
                                className="w-16 h-20 rounded-xl object-cover object-top border border-slate-200 bg-slate-100 flex-shrink-0"
                              />
                            ) : (
                              <div
                                aria-label={member.name}
                                className="w-16 h-20 rounded-xl bg-[#0a2540] text-white font-black text-lg tracking-wider flex items-center justify-center border border-slate-700 flex-shrink-0 select-none"
                              >
                                {getInitials(member.name)}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full mb-1">
                                <Clock className="w-3 h-3" /> {member.opdTimings || member.opdSchedule || dept}
                              </div>
                              <div className="font-bold text-slate-900 text-sm truncate flex items-center gap-1">
                                <span className="truncate">{member.name}</span>
                                {member.verified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                              </div>
                              <div className="text-xs font-semibold text-[#0f766e] truncate">
                                {member.role || member.department || member.subtitle || "Medical Specialist"}
                              </div>
                              {member.qualification && (
                                <div className="text-xs text-slate-600 line-clamp-1 mt-0.5">{member.qualification}</div>
                              )}
                              <div className="mt-2.5 flex gap-2">
                                <Link
                                  href={`/doctor/${member.id}`}
                                  className="bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition"
                                >
                                  Consult / Profile &rarr;
                                </Link>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {!isAutoExpanded && remaining > 0 && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDepts((prev) => ({ ...prev, [dept]: true }))
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:border-[#0f766e] text-xs font-bold text-[#0a2540] hover:text-[#0f766e] shadow-sm transition cursor-pointer"
                        >
                          + Show More ({remaining} more in {dept})
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Directory & Claim Banner — Unified Navy + Gold Card */}
        <section className="max-w-7xl mx-auto px-4 md:px-8 py-6">
          <div className="bg-[#0a2540] text-white border-2 border-[#d4af37] rounded-2xl p-6 flex flex-col md:flex-row justify-between items-center gap-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#f6df8d] flex items-center gap-1.5 mb-1">
                <BookOpen className="w-4 h-4" /> Official {institution.shortName} Health Directory &bull; DehaPa.com
              </div>
              <h3 className="text-xl font-black text-white">
                Are you a {institution.shortName} Faculty, Alumnus, PG Resident or Scholar?
              </h3>
              <p className="text-sm text-slate-200 mt-1">
                Claim your verified profile or submit your updated portrait and OPD schedule for both the official{" "}
                <strong>{institution.shortName} Directory PDF</strong> and <strong>DehaPa.com</strong>.
              </p>
            </div>
            <Link
              href="/claim"
              className="bg-[#f6df8d] hover:bg-amber-300 text-[#0a2540] font-black text-sm px-5 py-3 rounded-xl whitespace-nowrap transition"
            >
              Claim / Submit Profile &rarr;
            </Link>
          </div>
        </section>
      </main>

      <GlobalFooter />
    </div>
  );
}
