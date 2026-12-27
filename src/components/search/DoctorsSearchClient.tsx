"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import SquareTicket from "@/components/v2/SquareTicket";
import AdBanner from "@/components/v2/AdBanner";
import { getTaxonomyGroup } from "@/data/taxonomy";
import { getRealPhotoUrl } from "@/lib/avatar";
import { Search, MapPin } from "lucide-react";

interface DoctorItem {
  id: string;
  name: string;
  specialty: string;
  tier: string;
  rating: string;
  city?: string;
  hospital?: string;
  image?: string | null;
}

export default function DoctorsSearchClient({ initialDoctors }: { initialDoctors: DoctorItem[] }) {
  const [query, setQuery] = useState("");

  const filteredDoctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return initialDoctors;
    return initialDoctors.filter((d) =>
      `${d.name} ${d.specialty} ${d.city || ""} ${d.hospital || ""}`.toLowerCase().includes(q)
    );
  }, [initialDoctors, query]);

  const { general, specialists, superSpecialists } = useMemo(() => {
    const buckets = {
      superSpecialists: [] as DoctorItem[],
      specialists: [] as DoctorItem[],
      general: [] as DoctorItem[],
    };

    filteredDoctors.forEach((doc) => {
      const tierLower = (doc.tier || "").toLowerCase();
      if (tierLower.includes("super")) {
        buckets.superSpecialists.push(doc);
      } else if (tierLower.includes("general") || tierLower.includes("ayush") || tierLower.includes("mbbs")) {
        buckets.general.push(doc);
      } else if (tierLower === "specialist" || tierLower.includes("specialist")) {
        buckets.specialists.push(doc);
      } else {
        const group = getTaxonomyGroup(doc.specialty);
        if (group === "GENERAL") buckets.general.push(doc);
        else if (group === "SPECIALIST") buckets.specialists.push(doc);
        else buckets.superSpecialists.push(doc);
      }
    });

    return buckets;
  }, [filteredDoctors]);

  const renderGrid = (doctorsList: DoctorItem[]) => {
    if (doctorsList.length === 0) {
      return (
        <div className="w-full py-10 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm">
          No matching doctors in this category.
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {doctorsList.map((doc, index) => (
          <React.Fragment key={doc.id}>
            {index > 0 && index % 12 === 0 && (
              <div className="col-span-1 sm:col-span-2 md:col-span-3 lg:col-span-4">
                <AdBanner type="adsense" client="ca-pub-12345678" slot="87654321" />
              </div>
            )}
            <SquareTicket
              title={doc.name}
              subtitle={doc.specialty}
              rating={doc.rating || "4.8"}
              icon="👨‍⚕️"
              imageSrc={getRealPhotoUrl(doc.image) || undefined}
              href={`/doctor/${doc.id}`}
              actionText="View Profile"
            />
          </React.Fragment>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 pb-24">
      <section className="bg-[#0a2540] text-white border-b-4 border-[#d4af37] py-10 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-black">
            Find Verified <span className="text-[#f6df8d]">Doctors &amp; Specialists</span> ({filteredDoctors.length})
          </h1>
          <p className="text-slate-200 text-sm mt-2 max-w-2xl">
            Browse Super-Specialists, Specialists, and Physicians across VIMSAR, Kishori Global, and partner clinics.
          </p>
          <div className="mt-5 max-w-2xl relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search doctor name, specialty (Cardiology, Medicine...), or city..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-slate-900 text-sm focus:outline-none shadow-md"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs">
            <Link href="/vimsar" className="text-[#f6df8d] font-bold hover:underline inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Browse VIMSAR Burla (195+) &rarr;
            </Link>
            <Link href="/kishori-global" className="text-teal-300 font-bold hover:underline inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Browse Kishori Global (28) &rarr;
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 space-y-12">
        {superSpecialists.length > 0 && (
          <section>
            <h2 className="text-2xl font-black text-[#0a2540] mb-5">
              Super-Specialists ({superSpecialists.length})
            </h2>
            {renderGrid(superSpecialists)}
          </section>
        )}

        {specialists.length > 0 && (
          <section>
            <h2 className="text-2xl font-black text-[#0a2540] mb-5">
              Clinical Specialists ({specialists.length})
            </h2>
            {renderGrid(specialists)}
          </section>
        )}

        {general.length > 0 && (
          <section>
            <h2 className="text-2xl font-black text-[#0a2540] mb-5">
              General Physicians &amp; Primary Care ({general.length})
            </h2>
            {renderGrid(general)}
          </section>
        )}
      </div>
    </div>
  );
}
