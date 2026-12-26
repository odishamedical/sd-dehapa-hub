"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  GraduationCap,
  MapPin,
  Phone,
  Search,
  Stethoscope,
  Users,
  CalendarClock,
  ExternalLink,
  ShieldCheck,
  BedDouble,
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
  opdTimings?: string;
  whatsappBookingNumber?: string;
  profileImage?: string;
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

export default function InstitutionDirectoryView({ institution, members }: Props) {
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [query, setQuery] = useState<string>("");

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
  }, [members, roleFilter, deptFilter, query]);

  const buildWhatsAppBookingUrl = (member: DirectoryMember) => {
    const raw = (member.whatsappBookingNumber || "+917683811120").replace(/[^\d]/g, "");
    const phone = raw.length === 10 ? `91${raw}` : raw;
    const msg = encodeURIComponent(
      `Hello, I found ${member.name} (${member.department || member.subtitle || institution.shortName}) on DehaPa.com and would like to inquire about OPD / consultation availability.`
    );
    return `https://wa.me/${phone}?text=${msg}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      <V2Header />

      {/* Dark Hero Banner — light text only */}
      <section className="pt-24 md:pt-32 pb-12 px-4 md:px-8 bg-gradient-to-br from-slate-900 via-[#0a2540] to-slate-900 text-white">
        <div className="max-w-6xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-200 text-xs font-bold uppercase tracking-wider mb-4">
            <Building2 className="w-3.5 h-3.5" />
            Institutional Medical Directory &bull; Powered by DehaPa.com
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white leading-tight">
            {institution.fullName}
          </h1>
          <p className="mt-3 text-base md:text-lg text-slate-300 max-w-3xl">
            {institution.tagline}
          </p>

          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Established</div>
              <div className="text-lg font-bold text-white mt-0.5">{institution.established}</div>
            </div>
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Hospital Capacity</div>
              <div className="text-lg font-bold text-white mt-0.5">{institution.bedCapacity}</div>
            </div>
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">MBBS Intake</div>
              <div className="text-lg font-bold text-white mt-0.5">{institution.mbbsSeats}</div>
            </div>
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">PG Training</div>
              <div className="text-lg font-bold text-white mt-0.5">{institution.pgSeats}</div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-cyan-300" />
              {institution.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-cyan-300" />
              {institution.affiliation}
            </span>
            <a
              href={institution.officialWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-white underline underline-offset-4"
            >
              Official Website <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 md:px-8 py-10 space-y-10">
        {/* Heritage & Services Grid */}
        <section className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#0a2540] flex items-center gap-2 mb-3">
              <BedDouble className="w-5 h-5 text-cyan-600" />
              Heritage &amp; Infrastructure
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              {institution.historySummary}
            </p>
            <ul className="space-y-2 text-sm text-slate-700">
              {institution.infrastructureHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-cyan-600 font-bold">&bull;</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#0a2540] flex items-center gap-2 mb-3">
              <Stethoscope className="w-5 h-5 text-emerald-600" />
              Clinical &amp; Tertiary Care Services
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-700 mb-5">
              {institution.clinicalServices.map((svc) => (
                <li key={svc} className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{svc}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Are you a VIMSAR Faculty, Alumnus, PG Resident or MBBS Student?
              </div>
              <p className="text-xs text-slate-600">
                Submit your verified profile and portrait to appear in both the{" "}
                <strong>{institution.shortName} Directory PDF</strong> and{" "}
                <strong>DehaPa.com</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Filter Bar */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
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

          <div className="grid md:grid-cols-3 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search doctor name, specialty, batch year, or city..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              <option value="all">All Departments</option>
              {availableDepts.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Directory Members Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-[#0a2540] flex items-center gap-2">
              <Users className="w-5 h-5 text-cyan-600" />
              Verified Faculty, Alumni &amp; Scholars ({filteredMembers.length})
            </h2>
          </div>

          {filteredMembers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
              <p className="text-base font-semibold text-slate-700">
                No matching profiles loaded for {institution.shortName} yet.
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Once faculty, alumni, and scholars are synced from the {institution.shortName} Google Form into Firestore, their live cards will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredMembers.map((member) => (
                <div
                  key={member.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <img
                        src={
                          member.profileImage ||
                          "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=300"
                        }
                        alt={member.name}
                        className="w-16 h-16 rounded-xl object-cover object-top border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-bold text-slate-900 text-base truncate">
                            {member.name}
                          </h3>
                          {member.verified && (
                            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs font-semibold text-cyan-700 mt-0.5">
                          {member.department || member.subtitle || "Medical Specialist"}
                        </p>
                        {member.qualification && (
                          <p className="text-xs text-slate-600 mt-0.5">{member.qualification}</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      {member.currentHospital && (
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{member.currentHospital}</span>
                        </div>
                      )}
                      {member.location && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{member.location}</span>
                        </div>
                      )}
                      {member.opdTimings && (
                        <div className="flex items-center gap-1.5">
                          <CalendarClock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{member.opdTimings}</span>
                        </div>
                      )}
                      {member.batchYear && (
                        <div className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold mt-1">
                          Batch: {member.batchYear}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center gap-2">
                    <Link
                      href={`/doctor/${member.id}`}
                      className="flex-1 text-center px-3 py-2 rounded-xl bg-[#0a2540] hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                    >
                      View Full Profile
                    </Link>
                    <a
                      href={buildWhatsAppBookingUrl(member)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <GlobalFooter />
    </div>
  );
}
