"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

export function V3VerificationBadge({
  isVerified,
  size = "sm",
}: {
  isVerified: boolean;
  size?: "xs" | "sm";
}) {
  const cls =
    size === "xs"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-0.5 text-[11px]";

  if (isVerified) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 font-extrabold uppercase tracking-wide shrink-0 ${cls}`}
      >
        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
        Verified
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 text-rose-700 font-extrabold uppercase tracking-wide shrink-0 ${cls}`}
    >
      <ShieldAlert className="w-3 h-3 text-rose-600 shrink-0" />
      Unverified
    </span>
  );
}

export function V3UnverifiedModal({
  open,
  onClose,
  entityName,
  entityType,
  entityId,
  actionLabel,
  browseVerifiedHref,
  browseVerifiedLabel,
}: {
  open: boolean;
  onClose: () => void;
  entityName: string;
  entityType: "doctor" | "hospital" | "lab";
  entityId: string;
  actionLabel?: string;
  browseVerifiedHref: string;
  browseVerifiedLabel: string;
}) {
  if (!open) return null;

  const ownerLabel =
    entityType === "doctor"
      ? `Are you ${entityName}?`
      : entityType === "hospital"
      ? `Do you manage ${entityName}?`
      : `Do you manage ${entityName}?`;

  const claimHref = `/claim?id=${encodeURIComponent(entityId)}&type=${encodeURIComponent(
    entityType
  )}&name=${encodeURIComponent(entityName)}`;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Unverified Directory Listing Notice"
        className="bg-white rounded-2xl border border-[#D6E7F3] max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-[#092B4C] hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2 pr-6">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-300 text-rose-700 text-[11px] font-extrabold uppercase tracking-wide">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            Unverified • Public Directory Info
          </span>
          <h3 className="text-lg sm:text-xl font-black text-[#092B4C] leading-snug">
            {actionLabel ? `${actionLabel} Not Yet Activated` : "Online Service Not Yet Activated"}
          </h3>
        </div>

        <div className="bg-[#F3F8FC] border border-[#D6E7F3] rounded-xl p-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-[#0878D1] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[#092B4C]">Public Directory Information</strong> — Compiled from
            open-source medical registries &amp; public listings for patient awareness. Online
            booking, OPD slots, and video consultation are currently disabled until this profile is
            verified.
          </div>
        </div>

        <div className="space-y-2">
          <Link
            href={browseVerifiedHref}
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-[#0665B2] text-white text-xs sm:text-sm font-bold py-2.5 px-4 rounded-xl transition"
          >
            <ShieldCheck className="w-4 h-4" />
            {browseVerifiedLabel}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-2">
          <div className="text-xs sm:text-sm font-black text-[#092B4C]">{ownerLabel}</div>
          <p className="text-xs text-slate-700 leading-relaxed">
            Verify your profile to replace the Red Unverified badge with a{" "}
            <strong className="text-emerald-700">Verified</strong> badge and activate clinic visit
            &amp; video consultation booking.
          </p>
          <Link
            href={claimHref}
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-1.5 bg-[#092B4C] hover:bg-[#0878D1] text-white text-xs sm:text-sm font-bold py-2.5 px-4 rounded-xl transition"
          >
            Claim &amp; Activate Your Profile <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
