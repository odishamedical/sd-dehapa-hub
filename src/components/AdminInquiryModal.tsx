"use client";

import React, { useState, useEffect } from "react";
import { X, MessageSquare, CheckCircle2, ShieldCheck, Video } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

interface AdminInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  providerId: string;
  providerName: string;
  providerType: string;
}

export default function AdminInquiryModal({
  isOpen,
  onClose,
  providerId,
  providerName,
  providerType,
}: AdminInquiryModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [inquiryType, setInquiryType] = useState<"free_helpdesk" | "paid_video">("free_helpdesk");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setName(localStorage.getItem("sd_patient_name") || "");
      setPhone(localStorage.getItem("sd_patient_phone") || "");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError("");
    if (!name.trim() || phone.replace(/\D/g, "").length < 10 || !message.trim()) {
      setError("Please enter your name, 10-digit mobile number, and message.");
      return;
    }

    setSubmitting(true);
    try {
      localStorage.setItem("sd_patient_name", name.trim());
      localStorage.setItem("sd_patient_phone", phone.trim());
      const docRef = await addDoc(collection(db, "dehapa_inquiries"), {
        providerId,
        providerName,
        providerType,
        patientName: name.trim(),
        patientPhone: phone.trim(),
        patientCity: city.trim() || "Odisha",
        inquiryType,
        message: message.trim(),
        routedTo: "admin_first",
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setSubmittedId(docRef.id);
    } catch (err) {
      console.error("Failed to submit inquiry:", err);
      setError("Could not send inquiry right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 border-2 border-[#0a2540] rounded-2xl max-w-lg w-full p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 text-slate-600 hover:text-slate-900 p-1 rounded-lg bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        {submittedId ? (
          <div className="text-center py-6">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto mb-3" />
            <h3 className="text-xl font-black text-[#0a2540]">Inquiry Sent to DehaPa Helpdesk!</h3>
            <p className="text-sm text-slate-700 mt-2">
              Reference ID: <span className="font-mono font-bold text-[#0f766e]">{submittedId.slice(0, 8)}</span>
            </p>
            <p className="text-sm text-slate-700 mt-2">
              Our DehaPa care coordinator has received your request for <strong>{providerName}</strong> and will connect with you on <strong>{phone}</strong> shortly.
            </p>
            <button
              onClick={() => {
                setSubmittedId(null);
                setMessage("");
                onClose();
              }}
              className="mt-6 bg-[#0a2540] text-[#f6df8d] font-bold px-6 py-2.5 rounded-xl"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-1">
              <ShieldCheck className="w-4 h-4" /> DehaPa Private Care Bridge
            </div>
            <h3 className="text-xl font-black text-[#0a2540]">
              {providerType === "Doctor" ? `Consult / Inquire: ${providerName}` : `Contact ${providerName}`}
            </h3>
            <p className="text-xs text-slate-600 mt-1 mb-4">
              Doctor personal numbers are kept private. Free inquiries go to DehaPa Helpdesk; doctor chat &amp; video unlock after consultation booking.
            </p>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInquiryType("free_helpdesk")}
                  className={`p-2.5 rounded-xl border text-left text-xs font-bold transition ${
                    inquiryType === "free_helpdesk"
                      ? "bg-teal-50 border-[#0f766e] text-[#0a2540]"
                      : "bg-white border-slate-200 text-slate-700"
                  }`}
                >
                  <MessageSquare className="w-4 h-4 text-[#0f766e] mb-1" />
                  Free Inquiry to DehaPa Desk
                </button>
                <button
                  type="button"
                  onClick={() => setInquiryType("paid_video")}
                  className={`p-2.5 rounded-xl border text-left text-xs font-bold transition ${
                    inquiryType === "paid_video"
                      ? "bg-amber-50 border-[#d4af37] text-[#0a2540]"
                      : "bg-white border-slate-200 text-slate-700"
                  }`}
                >
                  <Video className="w-4 h-4 text-amber-700 mb-1" />
                  Request Paid Video / Chat
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(ev) => setName(ev.target.value)}
                    placeholder="e.g. Ramesh Sahu"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(ev) => setPhone(ev.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white text-slate-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Village / City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(ev) => setCity(ev.target.value)}
                  placeholder="e.g. Bargarh, Burla, Sambalpur"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Message / Health Question *</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(ev) => setMessage(ev.target.value)}
                  placeholder="Write your question, OPD timing request, or preferred video slot..."
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white text-slate-900"
                  required
                />
              </div>

              {error && <p className="text-xs font-bold text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#0f766e] hover:bg-teal-700 text-white font-black py-3 rounded-xl transition disabled:opacity-60"
              >
                {submitting ? "Sending..." : "Send to DehaPa Desk →"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
