"use client";

import React from "react";
import Link from "next/link";
import { Building2, Calendar, CheckCircle2 } from "lucide-react";
import { getRealPhotoUrl, getInitials } from "@/lib/avatar";

export function V3DoctorCard({ docItem }: { docItem: any }) {
  const photo = getRealPhotoUrl(docItem.image || docItem.profileImage);
  const hospitalName =
    docItem.affiliations?.[0]?.entityName ||
    (docItem.hospitalSlugs?.includes("vimsar")
      ? "VIMSAR, Burla"
      : docItem.hospitalSlugs?.includes("kishori-global")
      ? "Kishori Global Hospital"
      : docItem.city || "Odisha Healthcare Network");

  return (
    <div className="bg-white border border-[#DCE7F0] rounded-[14px] p-4 shadow-[0_3px_10px_rgba(9,43,76,0.06)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.10)] hover:-translate-y-[2px] transition duration-200 flex gap-3.5 items-stretch overflow-hidden">
      {/* Passport Portrait or Dark Initials */}
      <div className="w-24 sm:w-28 h-36 sm:h-40 rounded-xl overflow-hidden border border-[#DCE7F0] bg-[#092B4C] shrink-0 flex items-center justify-center">
        {photo ? (
          <img
            src={photo}
            alt={docItem.name}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <span className="text-2xl font-black text-white tracking-wider">
            {getInitials(docItem.name)}
          </span>
        )}
      </div>

      {/* Details & Action */}
      <div className="min-w-0 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-1.5">
            <h3 className="font-black text-[#092B4C] text-base leading-snug line-clamp-2">
              {docItem.name}
            </h3>
            {docItem.verifiedByDoctor && (
              <CheckCircle2
                className="w-4 h-4 text-[#0878D1] shrink-0 mt-0.5"
                aria-label="Verified Doctor"
              />
            )}
          </div>
          <div className="text-xs text-slate-600 mt-1 line-clamp-1">
            {docItem.qualification || "MBBS / MD"}
          </div>
          {docItem.designation && (
            <div className="text-[11px] font-medium text-slate-500 line-clamp-1 mt-0.5">
              {docItem.designation}
            </div>
          )}
          <span className="inline-block bg-[#eaf5ff] text-[#0878D1] border border-[#D5E6F5] text-xs font-bold px-2.5 py-0.5 rounded-full mt-2 max-w-full truncate">
            {docItem.subCategory || docItem.department || "Specialist"}
          </span>
          <div className="text-xs font-semibold text-slate-700 mt-2 flex items-center gap-1.5 truncate">
            <Building2 className="w-3.5 h-3.5 text-[#0878D1] shrink-0" />
            <span className="truncate">{hospitalName}</span>
          </div>
          <div className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-md mt-2 max-w-full">
            <Calendar className="w-3 h-3 shrink-0" />
            <span className="truncate">{docItem.opdTimings || "OPD Schedule"}</span>
          </div>
        </div>

        <div className="mt-3">
          <Link
            href={`/v3/doctors/${docItem.id}`}
            className="inline-flex items-center justify-center w-full bg-[#092B4C] hover:bg-[#0878D1] text-white text-xs sm:text-sm font-bold py-2.5 px-3 rounded-[10px] transition"
          >
            View Profile &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
