"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  PhoneCall,
  Ambulance,
  Droplets,
  Building2,
  MapPin,
  Clock,
  AlertTriangle,
  ShieldAlert,
  HeartPulse,
} from "lucide-react";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";

interface LiveAmbulance {
  id: string;
  name: string;
  city: string;
  district?: string;
  serviceType?: string;
  serviceAreas?: string;
  phone?: string;
  vehicleType?: string;
  contactVerifiedDate?: string;
  availabilityNote?: string;
}

const EMERGENCY_HELPLINES = [
  { number: "108", label: "Free Govt. Ambulance", desc: "24×7 Emergency Medical & Trauma Response (Odisha)" },
  { number: "102", label: "Janani Express (Maternal)", desc: "Free Ambulance for Pregnant Women & Newborns" },
  { number: "112", label: "National Emergency", desc: "Unified Police, Fire & Medical Emergency Helpline" },
];

const TRAUMA_HUBS = [
  {
    name: "VIMSAR Casualty & Trauma Center",
    city: "Burla, Sambalpur, Odisha – 768017",
    image: "/vimsar/vimsar_hero_building.jpg",
    services: ["24×7 Trauma & Casualty", "Burn & ICU Care", "Emergency Surgery", "Blood Bank (Transfusion Medicine)"],
    href: "/v3/hospitals/vimsar",
  },
  {
    name: "Kishori Global 24×7 ICU & Emergency",
    city: "Bargarh, Odisha – 768028",
    image: "/kishori/02_icu_emergency_1100.jpg",
    services: ["24×7 ICU & Ventilator Support", "Cardiac & Stroke Stabilization", "Emergency Obs & Gynae", "24×7 Pharmacy & Lab"],
    href: "/v3/hospitals/kishori-global",
  },
];

const BLOOD_BANKS = [
  {
    name: "VIMSAR Blood Bank (Dept. of Transfusion Medicine)",
    city: "VIMSAR Campus, Burla, Sambalpur",
    image: "/vimsar/depts/dept_transfusion_medicine.jpg",
    details: "24×7 Blood Grouping, Cross-Matching, Packed RBCs, Platelets, FFP & Component Therapy.",
    href: "/v3/hospitals/vimsar/departments/transfusion-medicine",
  },
  {
    name: "Kishori Global Blood Storage & Dialysis Support",
    city: "Bargarh, Odisha",
    image: "/kishori/06_blood_bank_dialysis_1100.jpg",
    details: "24×7 Emergency Cross-Match Coordination, Critical Care Transfusion & Dialysis Support.",
    href: "/v3/hospitals/kishori-global",
  },
];

export default function V3EmergencyPage() {
  const [ambulances, setAmbulances] = useState<LiveAmbulance[]>([]);

  useEffect(() => {
    const fetchAmbulances = async () => {
      try {
        const res = await fetch("/api/v3/public/config", { cache: "no-store" });
        const list: LiveAmbulance[] = [];
        if (res.ok) {
          const cfg = await res.json();
          for (const item of cfg.activeEmergencies || []) {
            list.push({
              id: item.id,
              name: item.name,
              city: item.city || item.district || "Odisha",
              district: item.district,
              serviceType: item.serviceType,
              serviceAreas: item.serviceAreas,
              phone: item.phone,
              vehicleType: (item.serviceType || "ambulance").replace(/_/g, " ").toUpperCase(),
              contactVerifiedDate: item.contactVerifiedDate,
              availabilityNote: item.availabilityNote,
            });
          }
        }
        setAmbulances(list);
      } catch {
        // fallback cleanly
      }
    };
    fetchAmbulances();
  }, []);

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#102A43] pb-20 md:pb-12 overflow-x-hidden w-full">
      <V3SubNav active="emergency" breadcrumbs={[{ label: "24×7 Emergency" }]} />

      {/* High-Clarity Emergency Hero */}
      <section className="bg-gradient-to-br from-[#fff1f2] via-[#ffe4e6]/70 to-[#f8fafc] border-b border-rose-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 bg-rose-600 text-white text-xs font-black px-3 py-1 rounded-full mb-3">
                <ShieldAlert className="w-3.5 h-3.5" /> 24×7 EMERGENCY &amp; TRAUMA SUPPORT
              </span>
              <h1 className="text-3xl md:text-5xl font-black text-[#092B4C] leading-tight">
                Immediate <span className="text-rose-600">Emergency</span> &amp; Ambulance Care
              </h1>
              <p className="text-sm md:text-[15px] text-[#52677D] mt-2.5 leading-relaxed max-w-2xl">
                Direct emergency helplines, 24×7 trauma &amp; ICU hospital hubs, blood banks, and ambulance services across Sambalpur, Burla, Bargarh, and Odisha.
              </p>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {EMERGENCY_HELPLINES.map((h) => (
                  <a
                    key={h.number}
                    href={`tel:${h.number}`}
                    className="bg-white border-2 border-rose-200 hover:border-rose-500 rounded-2xl p-4 shadow-sm transition group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-black text-rose-600">{h.number}</span>
                      <PhoneCall className="w-5 h-5 text-rose-600 group-hover:scale-110 transition-transform" />
                    </div>
                    <div className="font-black text-[#092B4C] text-sm mt-1">{h.label}</div>
                    <div className="text-[11.5px] text-[#52677D] mt-0.5 leading-snug">{h.desc}</div>
                  </a>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-md aspect-video rounded-2xl overflow-hidden border-2 border-white shadow-md">
                <img
                  src="/v3/depts/dept_emergency_icu.jpg"
                  alt="24x7 Emergency & Critical Care ICU"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 space-y-8">
        {/* 24x7 Trauma & ICU Hospital Hubs */}
        <section className="space-y-4">
          <h2 className="text-xl md:text-2xl font-black text-[#092B4C] flex items-center gap-2">
            <HeartPulse className="w-6 h-6 text-rose-600" /> 24&times;7 Trauma &amp; ICU Hospital Hubs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {TRAUMA_HUBS.map((hub) => (
              <div
                key={hub.name}
                className="bg-white border border-[#D6E7F3] rounded-[14px] overflow-hidden shadow-[0_4px_14px_rgba(9,43,76,0.07)] flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video w-full bg-slate-100 overflow-hidden">
                    <img src={hub.image} alt={hub.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-black text-[#092B4C]">{hub.name}</h3>
                    <p className="text-xs text-[#52677D] mt-1 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#00A99D] shrink-0" /> {hub.city}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {hub.services.map((s) => (
                        <span key={s} className="bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={hub.href}
                    className="inline-flex items-center justify-center w-full bg-[#092B4C] hover:bg-[#0878D1] text-white text-sm font-bold py-2.5 rounded-[10px] transition"
                  >
                    View Hospital Emergency &amp; Departments &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Blood Banks & Transfusion Medicine */}
        <section className="space-y-4">
          <h2 className="text-xl md:text-2xl font-black text-[#092B4C] flex items-center gap-2">
            <Droplets className="w-6 h-6 text-rose-600" /> Blood Banks &amp; Transfusion Support
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {BLOOD_BANKS.map((bb) => (
              <div
                key={bb.name}
                className="bg-white border border-[#D6E7F3] rounded-[14px] overflow-hidden shadow-[0_4px_14px_rgba(9,43,76,0.07)] flex flex-col sm:flex-row"
              >
                <div className="sm:w-52 aspect-video sm:aspect-auto shrink-0 bg-slate-100 overflow-hidden">
                  <img src={bb.image} alt={bb.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-black text-[#092B4C]">{bb.name}</h3>
                    <p className="text-xs text-[#52677D] mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#00A99D] shrink-0" /> {bb.city}
                    </p>
                    <p className="text-xs text-[#102A43] mt-2 leading-relaxed">{bb.details}</p>
                  </div>
                  <Link href={bb.href} className="mt-3 text-xs font-bold text-[#0878D1] hover:underline">
                    View Blood Bank Details &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Registered Ambulance Partners */}
        <section className="bg-white border border-[#D6E7F3] rounded-[14px] p-5 sm:p-6 shadow-[0_4px_14px_rgba(9,43,76,0.07)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-black text-[#092B4C] flex items-center gap-2">
              <Ambulance className="w-5 h-5 text-rose-600" /> Registered Ambulance Partners
            </h2>
            <Link href="/portal/ambulance" className="text-xs font-bold text-[#0878D1] hover:underline">
              Register Ambulance Service &rarr;
            </Link>
          </div>

          {ambulances.length === 0 ? (
            <div className="bg-[#FFF8EB] border border-amber-200/80 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#102A43]">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-black text-[#092B4C]">Dial 108 or 112 for immediate ambulance dispatch. </span>
                  Private ambulance operators in Sambalpur, Bargarh &amp; Odisha can register on DEHAPA to appear here.
                </div>
              </div>
              <Link
                href="/portal/ambulance"
                className="inline-flex items-center justify-center bg-[#092B4C] text-white text-xs font-bold px-4 py-2.5 rounded-lg shrink-0"
              >
                Join as Ambulance Partner
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ambulances.map((a) => (
                <div key={a.id} className="bg-[#F8FBFE] border border-[#D6E7F3] rounded-xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-black text-[#092B4C] text-sm">{a.name}</div>
                    <div className="text-xs text-[#52677D] mt-0.5 flex flex-wrap items-center gap-2">
                      <span>{a.vehicleType}</span> &bull; <span>{a.serviceAreas || a.city}</span>
                      {a.contactVerifiedDate && (
                        <span className="text-[#00A99D] font-bold">
                          &bull; Contact Verified: {a.contactVerifiedDate}
                        </span>
                      )}
                    </div>
                    {a.availabilityNote && (
                      <div className="text-[11px] text-amber-800 mt-1">{a.availabilityNote}</div>
                    )}
                  </div>
                  {a.phone && (
                    <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1.5 bg-rose-600 text-white text-xs font-bold px-3.5 py-2 rounded-lg shrink-0">
                      <PhoneCall className="w-3.5 h-3.5" /> Call
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <V3MobileBottomNav active="home" />
    </div>
  );
}
