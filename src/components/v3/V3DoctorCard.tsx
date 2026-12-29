"use client";

import React from "react";
import Link from "next/link";
import { Building2, Calendar, CheckCircle2 } from "lucide-react";
import { getRealPhotoUrl, getInitials } from "@/lib/avatar";

export function V3DoctorCard({ docItem }: { docItem: any }) {
  const photo = getRealPhotoUrl(docItem.image || docItem.profileImage);
  const hospitalName =
    docItem.affiliations?.[0]?.entityName ||
    docItem.clinicName ||
    (docItem.hospitalSlugs?.includes("vimsar")
      ? "VIMSAR, Burla"
      : docItem.hospitalSlugs?.includes("kishori-global")
      ? "Kishori Global Hospital"
      : docItem.city || "Odisha Healthcare Network");

  return (
    <div className="h-full bg-white border border-[#D6E7F3] rounded-[14px] p-4 shadow-[0_4px_14px_rgba(9,43,76,0.07)] hover:shadow-[0_8px_22px_rgba(9,43,76,0.11)] hover:-translate-y-[2px] transition duration-200 flex gap-4 items-stretch min-h-[210px]">
      {/* Portrait (100x125px+) or Dark Initials */}
      <div className="w-[100px] min-h-[125px] sm:w-[110px] sm:min-h-[138px] rounded-xl overflow-hidden border border-[#D6E7F3] bg-[#092B4C] shrink-0 flex items-center justify-center self-start">
        {photo ? (
          <img
            src={photo}
            alt={docItem.name}
            className="w-full h-[125px] sm:h-[138px] object-cover object-top"
          />
        ) : (
          <span className="text-2xl font-black text-white tracking-wider">
            {getInitials(docItem.name)}
          </span>
        )}
      </div>

      {/* Details & Action (Natural Wrapping, No Truncated Names/OPD) */}
      <div className="min-w-0 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-1.5">
            <h3 className="font-black text-[#092B4C] text-[16px] sm:text-[17px] leading-snug">
              {docItem.name}
            </h3>
            {docItem.verifiedByDoctor && (
              <CheckCircle2
                className="w-4 h-4 text-[#0878D1] shrink-0 mt-1"
                aria-label="Verified Doctor"
              />
            )}
          </div>
          <div className="text-[13.5px] sm:text-[14px] font-medium text-[#102A43] mt-1 leading-snug">
            {docItem.qualification || "Qualification not yet provided"}
          </div>
          {docItem.designation && (
            <div className="text-[13px] font-semibold text-[#52677D] mt-0.5 leading-snug">
              {docItem.designation}
            </div>
          )}
          <div className="mt-2">
            <span className="inline-block bg-[#EAF4FF] text-[#0878D1] border border-[#CFE4F5] text-xs font-bold px-2.5 py-0.5 rounded-full leading-snug">
              {docItem.subCategory || docItem.department || "Specialist"}
            </span>
          </div>
          <div className="text-[13px] sm:text-[13.5px] font-semibold text-[#52677D] mt-2 flex items-start gap-1.5 leading-snug">
            <Building2 className="w-4 h-4 text-[#0878D1] shrink-0 mt-0.5" />
            <span>{hospitalName}</span>
          </div>
          <div className="inline-flex items-start gap-1.5 bg-[#EAF8F2] border border-[#B8E8D0] text-[#087A56] text-[12.5px] font-bold px-2.5 py-1 rounded-md mt-2 leading-snug">
            <Calendar className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{docItem.opdTimings || "OPD schedule not yet provided"}</span>
          </div>
        </div>

        <div className="mt-4 pt-1">
          <Link
            href={`/v3/doctors/${docItem.id}`}
            className="inline-flex items-center justify-center w-full bg-[#092B4C] hover:bg-[#0878D1] text-white text-sm font-bold py-2.5 px-4 rounded-[10px] transition"
          >
            View Profile &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
