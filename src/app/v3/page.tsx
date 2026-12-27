"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { getRealPhotoUrl, getInitials } from "@/lib/avatar";
import {
  Search,
  MapPin,
  Ambulance,
  Droplets,
  HeartPulse,
  Stethoscope,
  Building2,
  Video,
  CalendarCheck,
  ShieldCheck,
  BookOpen,
  ArrowRight,
  Sparkles,
  FlaskConical,
  LayoutDashboard,
  Home,
  User,
  LayoutGrid,
} from "lucide-react";
import seedDoctors from "@/data/seed_doctors.json";

const DEFAULT_FEATURED_DOCTORS = (seedDoctors as any[])
  .filter((d) => d.image && d.image !== "/images/doctor.png")
  .slice(0, 6);

const DEPARTMENTS = [
  { name: "General Medicine", image: "/vimsar/depts/dept_general_medicine.jpg", tag: "Fever, BP & Diabetes" },
  { name: "General Surgery", image: "/vimsar/depts/dept_general_surgery.jpg", tag: "Laparoscopic & Trauma" },
  { name: "Cardiology", image: "/vimsar/depts/dept_cardiology.jpg", tag: "Heart & Chest Care" },
  { name: "Obstetrics & Gynaecology", image: "/vimsar/depts/dept_obs_gynae.jpg", tag: "Maternity & IVF" },
  { name: "Orthopaedics", image: "/vimsar/depts/dept_orthopaedics.jpg", tag: "Bone, Joint & Spine" },
  { name: "Paediatrics", image: "/vimsar/depts/dept_paediatrics.jpg", tag: "Child & Newborn Care" },
  { name: "Neurology", image: "/vimsar/depts/dept_neurology.jpg", tag: "Brain, Nerve & Stroke" },
  { name: "Ophthalmology", image: "/vimsar/depts/dept_ophthalmology.jpg", tag: "Eye & Vision Care" },
];

const QUICK_NAV = [
  { label: "Home", href: "/v3" },
  { label: "Doctors", href: "#featured-doctors" },
  { label: "Hospitals", href: "#explore-hospitals" },
  { label: "Departments", href: "#departments" },
  { label: "Diagnostics", href: "/search/labs" },
  { label: "Online Consultation", href: "#consultations" },
  { label: "Emergency", href: "#emergency", isEmergency: true },
  { label: "Dashboard", href: "/portal" },
];

const SEARCH_TABS = [
  { key: "doctors", label: "Find Doctor", placeholder: "Search doctor name or specialty (Cardiology, Medicine...)" },
  { key: "hospitals", label: "Find Hospital", placeholder: "Search hospital (VIMSAR, Kishori Global...)" },
  { key: "labs", label: "Find Diagnostic", placeholder: "Search MRI, CT Scan, Blood Test, Pathology..." },
] as const;

export default function V3HomepagePreview() {
  const router = useRouter();
  const [searchTab, setSearchTab] = useState<"doctors" | "hospitals" | "labs">("doctors");
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [featuredDoctors, setFeaturedDoctors] = useState<any[]>(DEFAULT_FEATURED_DOCTORS);

  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const snap = await getDoc(doc(db, "page_layouts", "v3_home"));
        if (snap.exists()) {
          const ids: string[] = snap.data()?.featuredDoctorIds || [];
          if (Array.isArray(ids) && ids.length > 0) {
            const byId = new Map((seedDoctors as any[]).map((d) => [d.id, d]));
            const picked = ids.map((id) => byId.get(id)).filter(Boolean).slice(0, 6);
            if (picked.length > 0) {
              setFeaturedDoctors(picked);
            }
          }
        }
      } catch {
        // Keep default featured doctors
      }
    };
    loadFeatured();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city.trim()) params.set("city", city.trim());
    router.push(`/search/${searchTab}${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const activePlaceholder = SEARCH_TABS.find((t) => t.key === searchTab)?.placeholder || "";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16 md:pb-0">
      {/* 1. Section Navigation Strip (Flush below Breadcrumbs) */}
      <nav className="bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {QUICK_NAV.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                item.isEmergency
                  ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                  : "text-slate-700 hover:bg-slate-100 hover:text-[#0a2540]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* 2. Option A: Bright Sky-Blue & White Hero (Mockup Style) */}
      <section className="bg-gradient-to-br from-sky-50 via-cyan-50/60 to-white text-[#0a2540] border-b border-sky-100">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <span className="inline-block bg-sky-100 text-[#0284c7] border border-sky-200 text-xs font-bold tracking-wider uppercase px-3 py-1 rounded-full mb-3">
              DehaPa.com &bull; All-in-One Healthcare Gateway
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-[#0a2540] leading-tight">
              Connect with Trusted <span className="text-[#0284c7]">Doctors, Hospitals</span> &amp; Diagnostic Centers
            </h1>
            <p className="text-slate-600 mt-3 text-sm md:text-base max-w-2xl font-medium">
              In-person OPD visits, online video consultations, diagnostic tests, and 24&times;7 emergency care across Odisha and beyond.
            </p>

            {/* Tabbed Search Widget */}
            <div className="mt-6">
              <div className="inline-flex bg-white border border-slate-200 rounded-t-xl p-1 gap-1 shadow-xs">
                {SEARCH_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setSearchTab(t.key)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      searchTab === t.key
                        ? "bg-[#0284c7] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#0a2540] hover:bg-slate-50"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <form
                onSubmit={handleSearch}
                className="bg-white border border-slate-200 rounded-b-2xl rounded-tr-2xl p-2 shadow-lg grid grid-cols-1 md:grid-cols-12 gap-2"
              >
                <div className="md:col-span-6 relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={activePlaceholder}
                    className="w-full pl-10 pr-3 py-3 text-sm text-slate-900 rounded-xl focus:outline-none"
                  />
                </div>
                <div className="md:col-span-4 relative flex items-center border-t md:border-t-0 md:border-l border-slate-200">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City (Sambalpur, Bargarh, Burla...)"
                    className="w-full pl-10 pr-3 py-3 text-sm text-slate-900 rounded-xl focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="md:col-span-2 bg-[#0284c7] hover:bg-sky-700 text-white font-bold text-sm py-3 px-5 rounded-xl transition cursor-pointer shadow-sm"
                >
                  Search
                </button>
              </form>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span>
                Are you a Doctor or Specialist?{" "}
                <Link href="/join?role=doctor" className="text-[#0f766e] font-bold hover:underline">
                  Join DehaPa Free in 30 Seconds &rarr;
                </Link>
              </span>
            </div>
          </div>

          {/* Right Side: 3 Crisp Quick-Action Cards */}
          <div className="lg:col-span-5 space-y-3">
            <Link
              href="/contact"
              className="bg-white text-slate-900 rounded-2xl p-4 shadow-md border border-slate-200 hover:border-[#0284c7] hover:shadow-lg hover:translate-x-1 transition flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-sky-50 text-[#0284c7] flex items-center justify-center shrink-0">
                <CalendarCheck className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="font-black text-[#0a2540] text-sm">Book In-Person OPD Visit</div>
                <div className="text-xs text-slate-600">VIMSAR, Kishori Global &amp; Partner Hospitals</div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0284c7]" />
            </Link>

            <Link
              href="/search/doctors?mode=instant"
              className="bg-white text-slate-900 rounded-2xl p-4 shadow-md border border-slate-200 hover:border-[#0f766e] hover:shadow-lg hover:translate-x-1 transition flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-[#0f766e] flex items-center justify-center shrink-0">
                <Video className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="font-black text-[#0a2540] text-sm">Online Video Consultation</div>
                <div className="text-xs text-slate-600">Video, Chat &amp; Digital Prescription from Home</div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0f766e]" />
            </Link>

            <Link
              href="/search/labs"
              className="bg-white text-slate-900 rounded-2xl p-4 shadow-md border border-slate-200 hover:border-indigo-400 hover:shadow-lg hover:translate-x-1 transition flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <FlaskConical className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="font-black text-[#0a2540] text-sm">Find Diagnostic Centers &amp; Tests</div>
                <div className="text-xs text-slate-600">MRI, CT, Pathology &amp; Home Sample Collection</div>
              </div>
              <ArrowRight className="w-4 h-4 text-indigo-600" />
            </Link>
          </div>
        </div>
      </section>

      {/* Icon-Rich 5-Stat Trust Pills */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: "Doctors", value: "227+ Verified", href: "/search/doctors", icon: Stethoscope, tone: "bg-sky-50 text-[#0284c7]" },
            { label: "Hospitals", value: "5+ Partner Hubs", href: "#explore-hospitals", icon: Building2, tone: "bg-teal-50 text-[#0f766e]" },
            { label: "Departments", value: "27+ Specialties", href: "#departments", icon: LayoutGrid, tone: "bg-indigo-50 text-indigo-600" },
            { label: "Diagnostics", value: "Test Booking", href: "/search/labs", icon: FlaskConical, tone: "bg-purple-50 text-purple-600" },
            { label: "Online Consult", value: "From Anywhere", href: "#consultations", icon: Video, tone: "bg-emerald-50 text-emerald-600" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Link
                key={stat.label}
                href={stat.href}
                className="rounded-xl border border-slate-200 bg-white hover:border-[#0284c7] hover:shadow-sm px-3.5 py-3 transition flex items-center gap-3"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-[#0a2540]">{stat.label}</div>
                  <div className="text-[11px] font-semibold text-slate-600 truncate">{stat.value}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Clean Soft-Rose Emergency Quick-Help Bar */}
      <section id="emergency" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-2">
        <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-3 grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link
            href="/search/ambulances"
            className="bg-white rounded-xl p-3.5 shadow-xs hover:shadow-md transition flex items-center gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Ambulance className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-rose-600">24&times;7 Dispatch</div>
              <div className="font-bold text-[#0a2540] text-sm">Emergency Ambulances</div>
            </div>
          </Link>

          <Link
            href="/vimsar"
            className="bg-white rounded-xl p-3.5 shadow-xs hover:shadow-md transition flex items-center gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-rose-600">24&times;7 Blood Centre</div>
              <div className="font-bold text-[#0a2540] text-sm">Blood Banks &amp; Components</div>
            </div>
          </Link>

          <Link
            href="/search/hospitals"
            className="bg-white rounded-xl p-3.5 shadow-xs hover:shadow-md transition flex items-center gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-rose-600">Critical Care</div>
              <div className="font-bold text-[#0a2540] text-sm">24&times;7 Emergency Hospitals</div>
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Meet Our Doctors (2 Rows = 6 A|B/C Passport-Ticket Cards) */}
      <section id="featured-doctors" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-black text-[#0a2540] flex items-center gap-2">
              <Stethoscope className="w-6 h-6 text-[#0f766e]" /> Meet Our Doctors
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Consult with experienced &amp; trusted specialists from VIMSAR Burla and Kishori Global Hospital.
            </p>
          </div>
          <Link href="/search/doctors" className="text-sm font-bold text-[#0f766e] hover:underline">
            View All 227+ Doctors &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredDoctors.slice(0, 6).map((docItem) => {
            const photo = getRealPhotoUrl(docItem.image || docItem.profileImage);
            return (
              <div
                key={docItem.id}
                className="bg-white border border-slate-200 border-t-4 border-t-[#0f766e] rounded-2xl p-4 shadow-sm hover:shadow-md transition flex gap-4 items-stretch"
              >
                {/* A: Full Passport-Ratio Portrait */}
                <div className="w-24 h-32 rounded-xl overflow-hidden border border-slate-200 bg-[#0a2540] shrink-0 flex items-center justify-center">
                  {photo ? (
                    <img
                      src={photo}
                      alt={docItem.name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="text-xl font-black text-white tracking-wider">
                      {getInitials(docItem.name)}
                    </span>
                  )}
                </div>

                {/* B + C: Details on Top, Link Button at Bottom */}
                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="inline-block bg-slate-100 text-[#0a2540] text-[10px] font-bold px-2 py-0.5 rounded-full mb-1.5">
                      {docItem.hospitalSlugs?.includes("vimsar") ? "VIMSAR, Burla" : "Kishori Global Hospital"}
                    </span>
                    <h3 className="font-bold text-[#0a2540] text-sm leading-snug line-clamp-2">
                      {docItem.name}
                    </h3>
                    <div className="text-xs font-semibold text-[#0f766e] mt-1 truncate">
                      {docItem.subCategory || docItem.department || "Specialist"}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                      {docItem.qualification || "MBBS / MD"}
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100">
                    <Link
                      href={`/doctor/${docItem.id}`}
                      className="inline-flex items-center justify-center w-full bg-[#0a2540] hover:bg-[#0f766e] text-white text-xs font-bold py-2 px-3 rounded-lg transition"
                    >
                      View Profile &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex justify-end">
          <Link
            href="/search/doctors"
            className="inline-flex items-center gap-2 bg-[#0f766e] hover:bg-teal-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-sm transition"
          >
            Load More Doctors &rarr;
          </Link>
        </div>
      </section>

      {/* 5. Explore Hospitals (1 Medical College + 4 Corporate Hospitals) */}
      <section id="explore-hospitals" className="bg-white border-y border-slate-200 py-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl md:text-3xl font-black text-[#0a2540] flex items-center gap-2">
                <Building2 className="w-6 h-6 text-[#0f766e]" /> Explore Hospitals
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Medical College teaching hospital &amp; partner corporate hospitals with department-wise doctors.
              </p>
            </div>
            <Link href="/search/hospitals" className="text-sm font-bold text-[#0f766e] hover:underline">
              All Hospitals &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Medical College Spotlight */}
            <Link
              href="/vimsar"
              className="lg:col-span-5 bg-[#0a2540] text-white rounded-2xl overflow-hidden border-2 border-[#d4af37] shadow-md hover:shadow-xl transition flex flex-col justify-between"
            >
              <img
                src="/vimsar/vimsar_hero_building.jpg"
                alt="VIMSAR Burla"
                className="w-full h-44 object-cover"
              />
              <div className="p-5">
                <span className="inline-block bg-[#0f766e] text-white text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full mb-2">
                  Govt. Medical College &bull; Est. 1959
                </span>
                <h3 className="text-xl font-black text-white">VIMSAR, Burla</h3>
                <p className="text-xs text-slate-300 mt-1">
                  1,400+ indoor beds &bull; 27+ departments &bull; 195+ faculty &amp; specialists
                </p>
                <div className="mt-4 text-xs font-bold text-[#f6df8d]">Open VIMSAR Directory &rarr;</div>
              </div>
            </Link>

            {/* 4 Corporate / Partner Hospitals with Real Visuals (No Dashed Boxes) */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                href="/kishori-global"
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between group"
              >
                <img
                  src="/kishori/New_Buliding_Kishori_Global_1200.jpg"
                  alt="Kishori Global Hospital, Bargarh"
                  className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="p-4">
                  <span className="inline-block bg-teal-50 text-[#0f766e] text-[10px] font-bold uppercase px-2 py-0.5 rounded-full mb-1.5">
                    NABH-Certified &bull; Bargarh
                  </span>
                  <h3 className="font-black text-[#0a2540] text-sm">Kishori Global Hospital</h3>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                    28+ specialists, Kishori IVF, 24&times;7 ICU, SNCU &amp; Modular OTs.
                  </p>
                  <div className="mt-2.5 text-xs font-bold text-[#0f766e]">View Hospital &amp; 28 Doctors &rarr;</div>
                </div>
              </Link>

              {[
                {
                  badge: "Super-Specialty Partner",
                  title: "Regional Cardiac & Trauma Hub",
                  desc: "24×7 Emergency, Cath Lab, ICU & Multispeciality Care.",
                  img: "/vimsar/unit_sickle_cell.jpg",
                  href: "/search/hospitals",
                  cta: "Explore Hospitals →",
                },
                {
                  badge: "Diagnostics & OPD Hub",
                  title: "Regional Diagnostic & Care Centre",
                  desc: "MRI, CT Scan, Digital X-Ray, Pathology & Visiting Specialists.",
                  img: "/vimsar/unit_rdc_diagnostic.jpg",
                  href: "/search/labs",
                  cta: "Explore Diagnostics →",
                },
                {
                  badge: "Hospital Onboarding",
                  title: "Partner Your Hospital on DehaPa",
                  desc: "Showcase departments, linked doctors & OPD schedules.",
                  img: "/vimsar/unit_opd.jpg",
                  href: "/join?role=hospital",
                  cta: "Register Hospital →",
                },
              ].map((h) => (
                <Link
                  key={h.title}
                  href={h.href}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between group"
                >
                  <img
                    src={h.img}
                    alt={h.title}
                    className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="p-4">
                    <span className="inline-block bg-sky-50 text-[#0284c7] text-[10px] font-bold uppercase px-2 py-0.5 rounded-full mb-1.5">
                      {h.badge}
                    </span>
                    <h3 className="font-bold text-[#0a2540] text-sm">{h.title}</h3>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{h.desc}</p>
                    <div className="mt-2.5 text-xs font-bold text-[#0284c7]">{h.cta}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Browse Medical Departments */}
      <section id="departments" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-black text-[#0a2540]">Browse Medical Departments</h2>
            <p className="text-sm text-slate-600 mt-1">Pick a department to find matching specialists.</p>
          </div>
          <Link href="/vimsar#doctors" className="text-sm font-bold text-[#0f766e] hover:underline">
            All 27+ Departments &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {DEPARTMENTS.map((dept) => (
            <Link
              key={dept.name}
              href={`/search/doctors?q=${encodeURIComponent(dept.name)}`}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition group"
            >
              <img src={dept.image} alt={dept.name} className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300" />
              <div className="p-3.5">
                <div className="font-bold text-[#0a2540] text-sm line-clamp-1">{dept.name}</div>
                <div className="text-[11px] text-[#0f766e] font-semibold mt-0.5">{dept.tag}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. Online vs Offline Consultations + Diagnostics */}
      <section id="consultations" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 border-t-4 border-t-[#0f766e] rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0f766e] flex items-center justify-center mb-4">
                <Video className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-black text-[#0a2540]">Online Video Consultation</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Consult verified specialists via HD video or secure chat from home. Prescriptions delivered digitally.
              </p>
            </div>
            <Link href="/search/doctors?mode=instant" className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0f766e] hover:underline">
              Talk to Online Doctor &rarr;
            </Link>
          </div>

          <div className="bg-white border border-slate-200 border-t-4 border-t-[#0a2540] rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#0a2540] flex items-center justify-center mb-4">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-black text-[#0a2540]">In-Clinic / Hospital OPD</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Check hospital OPD days or send a free appointment inquiry through the DehaPa Patient Helpdesk.
              </p>
            </div>
            <Link href="/contact" className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0a2540] hover:underline">
              Ask DehaPa Helpdesk &rarr;
            </Link>
          </div>

          <div className="bg-white border border-slate-200 border-t-4 border-t-[#d4af37] rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4">
                <FlaskConical className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-black text-[#0a2540]">Diagnostic Labs &amp; Scans</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Find MRI, CT, Ultrasound, Pathology labs, and home blood sample collection centers near you.
              </p>
            </div>
            <Link href="/search/labs" className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:underline">
              Find Diagnostic Centers &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* 8. Featured Paid Placements & AdSense Banner */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#0a2540] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#d4af37]" /> Featured Healthcare Partners
          </h2>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Promotional Slots</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {["Featured Hospital Partner", "Featured Diagnostic Center", "Featured Pharmacy / Wellness"].map((title) => (
            <Link
              key={title}
              href="/contact"
              className="bg-white border border-slate-200 border-t-4 border-t-[#d4af37] rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <span className="inline-block bg-amber-50 text-amber-800 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full mb-2">
                  Featured Partner
                </span>
                <div className="font-bold text-[#0a2540] text-sm">{title}</div>
                <p className="text-xs text-slate-600 mt-1">Priority healthcare placement on DehaPa.com.</p>
              </div>
              <div className="mt-3 text-xs font-bold text-[#0284c7]">Book Partner Slot &rarr;</div>
            </Link>
          ))}
        </div>

        <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-5 text-center">
          <div className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Google AdSense / Healthcare Sponsor Leaderboard (728&times;90 / 320&times;100)
          </div>
        </div>
      </section>

      {/* 9. Official ISBN Medical Books + Join for Healthcare Professionals */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#0f766e] flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" /> DehaPa Medical &amp; Wisdom Books (Official ISBN)
            </div>
            <h3 className="text-xl font-black text-[#0a2540] mt-1">
              71+ Free Patient Health Chapters &amp; Clinical Guides
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Read Pregnancy &amp; Motherhood, Fertility Guide, Complete Life Gita, and Beyond the Leaf—written by senior doctors.
            </p>
          </div>
          <Link
            href="/guides"
            className="bg-[#0a2540] hover:bg-[#0f766e] text-white text-xs font-bold px-5 py-3 rounded-xl whitespace-nowrap transition"
          >
            Read Free Health Guides &rarr;
          </Link>
        </div>

        <div className="bg-[#0a2540] text-white border-2 border-[#d4af37] rounded-3xl p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-[#f6df8d] flex items-center gap-1.5 mb-2">
              <ShieldCheck className="w-4 h-4" /> For Doctors, Hospitals &amp; Specialists
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white">
              Grow Your Medical Practice on DehaPa.com
            </h2>
            <p className="text-sm text-slate-200 mt-2 leading-relaxed">
              Register as a Specialist or Super-Specialist in 30 seconds. Manage consultation fees, OPD timings, multiple hospital attachments, services, and publications from your Doctor Dashboard—with zero spam phone calls.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/join?role=doctor"
              className="inline-flex items-center gap-2 bg-[#f6df8d] hover:bg-amber-300 text-[#0a2540] font-black text-sm px-6 py-3.5 rounded-xl transition"
            >
              Join as Doctor <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/portal/doctor/express"
              className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm px-5 py-3.5 rounded-xl border border-slate-600 transition"
            >
              <LayoutDashboard className="w-4 h-4" /> Doctor Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Sticky Mobile App Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-lg grid grid-cols-5 py-2 px-1 text-center">
        <Link href="/v3" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-[#0f766e]">
          <Home className="w-4 h-4" /> Home
        </Link>
        <Link href="/search/doctors" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-600">
          <Stethoscope className="w-4 h-4" /> Doctors
        </Link>
        <Link href="/search/doctors?mode=instant" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-600">
          <Video className="w-4 h-4" /> Consult
        </Link>
        <Link href="#emergency" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-rose-600">
          <HeartPulse className="w-4 h-4" /> Emergency
        </Link>
        <Link href="/portal" className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-600">
          <User className="w-4 h-4" /> Portal
        </Link>
      </div>
    </div>
  );
}
