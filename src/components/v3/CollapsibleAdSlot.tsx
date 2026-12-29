"use client";

import React from "react";
import Link from "next/link";

export interface SponsorAd {
  title: string;
  subtitle: string;
  href: string;
  cta?: string;
}

export function CollapsibleAdSlot({
  slotId,
  sponsor,
  label = "Sponsored",
}: {
  slotId?: string;
  sponsor?: SponsorAd;
  label?: string;
}) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

  // Collapse completely (0px) when neither AdSense nor a sponsor banner is active
  if (!sponsor && (!adsenseClient || !slotId)) {
    return null;
  }

  if (sponsor) {
    return (
      <div className="bg-gradient-to-br from-[#F8FBFE] to-[#EAF4FF] border border-[#CFE4F5] rounded-[14px] p-4 shadow-[0_3px_10px_rgba(9,43,76,0.05)] space-y-2">
        <span className="inline-block bg-white text-[#0878D1] border border-[#CFE4F5] text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
          {label}
        </span>
        <div className="font-black text-[#092B4C] text-sm leading-snug">{sponsor.title}</div>
        <p className="text-xs text-[#52677D] leading-relaxed">{sponsor.subtitle}</p>
        <Link
          href={sponsor.href}
          className="inline-flex items-center justify-center w-full bg-[#0878D1] hover:bg-sky-700 text-white text-xs font-bold py-2 rounded-lg transition"
        >
          {sponsor.cta || "Learn More"} &rarr;
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#D6E7F3] rounded-[14px] p-3 text-center overflow-hidden">
      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
        {label}
      </div>
      <ins
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={adsenseClient}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
