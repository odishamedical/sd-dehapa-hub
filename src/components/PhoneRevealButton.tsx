"use client";

import React, { useState } from "react";
import { MessageSquare } from "lucide-react";
import AdminInquiryModal from "./AdminInquiryModal";

interface PhoneRevealButtonProps {
  phoneNumber?: string;
  providerId: string;
  providerName: string;
  providerType: string;
}

/**
 * Privacy-first replacement: Never exposes personal doctor/provider phone numbers.
 * Opens the Admin-First DehaPa Helpdesk & Paid Consultation Inquiry Modal.
 */
export default function PhoneRevealButton({
  providerId,
  providerName,
  providerType,
}: PhoneRevealButtonProps) {
  const [open, setOpen] = useState(false);

  const label = (() => {
    switch (providerType) {
      case "Doctor":
        return "Consult / Ask DehaPa Desk";
      case "Hospital":
        return "OPD / Admission Inquiry";
      case "Pharmacy":
        return "Medicine Inquiry";
      case "Lab":
        return "Book Test / Home Collection";
      case "Ambulance":
        return "Request Emergency Dispatch";
      default:
        return "Ask DehaPa Helpdesk";
    }
  })();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-bold text-white bg-[#0f766e] px-4 py-2 rounded-xl shadow-sm hover:bg-teal-700 transition-colors inline-flex items-center gap-2"
      >
        <MessageSquare className="w-4 h-4" />
        {label}
      </button>

      <AdminInquiryModal
        isOpen={open}
        onClose={() => setOpen(false)}
        providerId={providerId}
        providerName={providerName}
        providerType={providerType}
      />
    </>
  );
}
