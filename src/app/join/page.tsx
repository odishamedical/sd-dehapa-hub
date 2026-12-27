"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, FlaskConical, Stethoscope, Truck, Activity, ArrowRight, ShieldCheck, CheckCircle } from "lucide-react";
import Link from "next/link";
import { db, auth } from "@/lib/firebase";
import { doc, setDoc, addDoc, collection, serverTimestamp } from "firebase/firestore";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { INSTITUTIONS } from "@/data/institutions";

const SPECIALTIES = [
  "General Medicine",
  "General Surgery",
  "Obstetrics & Gynaecology",
  "Paediatrics",
  "Orthopaedics",
  "Cardiology",
  "Neurology",
  "Neurosurgery",
  "Urology",
  "Nephrology",
  "Plastic Surgery",
  "Surgical Oncology",
  "Ophthalmology",
  "ENT",
  "Dermatology",
  "Psychiatry",
  "Pulmonary Medicine",
  "Dentistry",
  "Radiodiagnosis",
  "Anaesthesiology",
  "Pathology",
  "Microbiology",
  "Pharmacology",
  "Community Medicine",
  "Forensic Medicine",
  "Anatomy",
  "Physiology",
  "Biochemistry",
  "Other Specialty",
];

function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function JoinV2Content() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const role = searchParams.get("role");
  const initialInst = searchParams.get("institution") || "";
  const initialMemberRole = searchParams.get("memberRole") || "consultant";

  const [isClient, setIsClient] = useState(false);
  useEffect(() => {
    setIsClient(true);
  }, []);

  const categories = [
    { id: "doctor", icon: Stethoscope, label: "Doctor / SR / PG Student", desc: "Faculty, Senior Residents, PG Scholars & Independent Practitioners", color: "text-teal-700", bg: "bg-teal-50", border: "hover:border-teal-400" },
    { id: "hospital", icon: Building2, label: "Hospital / Clinic", desc: "Register your healthcare facility & attach doctors", color: "text-rose-600", bg: "bg-rose-50", border: "hover:border-rose-400" },
    { id: "lab", icon: FlaskConical, label: "Diagnostic Lab", desc: "Partner your pathology or radiology lab", color: "text-purple-600", bg: "bg-purple-50", border: "hover:border-purple-400" },
    { id: "pharmacy", icon: Activity, label: "Pharmacy", desc: "Register your medical store", color: "text-amber-600", bg: "bg-amber-50", border: "hover:border-amber-400" },
    { id: "ambulance", icon: Truck, label: "Ambulance Service", desc: "Join our emergency response fleet", color: "text-blue-600", bg: "bg-blue-50", border: "hover:border-blue-400" },
  ];

  const [affiliationType, setAffiliationType] = useState<"institute" | "independent">(
    initialInst ? "institute" : "institute"
  );
  const [institutionSlug, setInstitutionSlug] = useState<string>(initialInst || "vimsar");
  const [customInstitute, setCustomInstitute] = useState<string>("");
  const [memberRole, setMemberRole] = useState<string>(initialMemberRole);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [formState, setFormState] = useState({
    name: "",
    phone: "",
    email: "",
    specialization: "General Medicine",
    city: initialInst === "vimsar" ? "Burla, Sambalpur" : "",
    clinicName: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");

    try {
      if (!auth.currentUser) {
        await signInWithPopup(auth, new GoogleAuthProvider());
      }

      const isDoctor = role === "doctor";
      const instName =
        affiliationType === "institute"
          ? institutionSlug === "other"
            ? customInstitute || "Medical Institute"
            : INSTITUTIONS[institutionSlug]?.shortName || institutionSlug
          : formState.clinicName || "Independent Clinic";

      const baseSlug = slugify(formState.name);
      const docId =
        isDoctor && affiliationType === "institute" && institutionSlug !== "other"
          ? `${baseSlug}-${institutionSlug}`
          : baseSlug || `provider-${Date.now()}`;

      const roleLabelMap: Record<string, string> = {
        faculty: "Faculty",
        sr: "Senior Resident",
        pg: "PG Student",
        "pg-1": "PG Student (1st Year)",
        "pg-2": "PG Student (2nd Year)",
        "pg-3": "PG Student (3rd Year)",
        alumni: "Alumni Specialist",
        consultant: "Consultant / Independent Doctor",
      };

      const mappedMemberRole =
        memberRole.startsWith("pg") || memberRole === "sr"
          ? "pg"
          : memberRole === "alumni"
          ? "alumni"
          : "faculty";

      if (isDoctor) {
        await setDoc(
          doc(db, "directory", docId),
          {
            id: docId,
            customSlug: docId,
            name: formState.name.trim(),
            type: "doctor",
            category: "Doctor",
            subCategory: formState.specialization,
            department: formState.specialization,
            designation: roleLabelMap[memberRole] || "Doctor",
            memberRole: mappedMemberRole,
            institution: instName,
            institutionSlug: affiliationType === "institute" && institutionSlug !== "other" ? institutionSlug : "",
            hospitalSlugs: affiliationType === "institute" && institutionSlug !== "other" ? [institutionSlug] : [],
            currentHospital: instName,
            city: formState.city.trim() || "Odisha",
            state: "Odisha",
            privatePhone: formState.phone.trim(),
            email: formState.email.trim() || auth.currentUser?.email || "",
            ownerUid: auth.currentUser?.uid || "",
            verifiedByDoctor: true,
            verified: false,
            rating: "4.8",
            reviews: "0",
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        await addDoc(collection(db, "dehapa_inquiries"), {
          inquiryType: "doctor_onboarding",
          providerId: docId,
          providerName: formState.name.trim(),
          patientName: formState.name.trim(),
          patientPhone: formState.phone.trim(),
          patientCity: formState.city.trim(),
          message: `New ${roleLabelMap[memberRole] || "Doctor"} registration (${instName} • ${formState.specialization})`,
          status: "new",
          createdAt: serverTimestamp(),
        });

        localStorage.setItem("sd_doctor_slug", docId);
        localStorage.setItem("sd_doctor_name", formState.name.trim());
        router.push("/portal/doctor/express");
        return;
      }

      // Non-doctor partner onboarding
      await addDoc(collection(db, "dehapa_inquiries"), {
        inquiryType: `${role}_onboarding`,
        providerName: formState.name.trim(),
        patientName: formState.name.trim(),
        patientPhone: formState.phone.trim(),
        patientCity: formState.city.trim(),
        message: `New ${role} registration: ${formState.name} (${formState.specialization})`,
        status: "new",
        createdAt: serverTimestamp(),
      });
      setIsSubmitted(true);
    } catch (err: any) {
      console.error("Onboarding error:", err);
      setErrorMsg(err?.message || "Could not complete registration. Please allow the Google Sign-In popup and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isClient) return null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-24">
      {!role ? (
        <>
          <section className="bg-[#0a2540] text-white border-b-4 border-[#d4af37] pt-24 pb-12 px-4 md:px-8 text-center">
            <div className="max-w-3xl mx-auto">
              <span className="inline-block bg-[#0f766e] text-white text-xs font-bold tracking-wider uppercase px-3 py-1 rounded-full mb-3">
                Verified Healthcare Network &bull; DehaPa.com
              </span>
              <h1 className="text-3xl md:text-5xl font-black leading-tight">
                Join <span className="text-[#f6df8d]">DehaPa.com</span> in 30 Seconds
              </h1>
              <p className="text-slate-200 mt-3 text-base">
                Register quickly to unlock your Doctor Dashboard—update consultation fees, OPD timings, education, services, and publications anytime.
              </p>
            </div>
          </section>

          <section className="max-w-5xl mx-auto px-4 md:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => router.push(`/join?role=${cat.id}`)}
                    className={`flex flex-col items-start p-7 border border-slate-200 bg-white rounded-2xl transition-all duration-200 group shadow-sm hover:shadow-md hover:-translate-y-1 text-left cursor-pointer ${cat.border}`}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${cat.bg} ${cat.color}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-black text-[#0a2540] mb-1.5">{cat.label}</h3>
                    <p className="text-slate-600 text-sm mb-6 leading-relaxed">{cat.desc}</p>
                    <div className="mt-auto flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0f766e]">
                      Start 30-Sec Setup <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <section className="max-w-3xl mx-auto px-4 md:px-8 pt-24 pb-12">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-[#0f766e] text-xs font-bold tracking-wider uppercase mb-4">
              <ShieldCheck className="w-4 h-4" /> {role.toUpperCase()} QUICK REGISTRATION
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-[#0a2540]">
              {role === "doctor" ? "Create Your Doctor Profile & Dashboard" : `Register Your ${role}`}
            </h1>
            <p className="text-slate-600 text-sm md:text-base mt-2">
              {role === "doctor"
                ? "Enter these quick basics now—you'll go straight to your Dashboard to set consultation fees, OPD timings, education, services & publications."
                : "Submit your details and our verification team will activate your listing."}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm">
            {!isSubmitted ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                    {errorMsg}
                  </div>
                )}

                {role === "doctor" && (
                  <>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                        1. Practice Type
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setAffiliationType("institute")}
                          className={`p-3.5 rounded-xl border text-left text-sm font-bold transition cursor-pointer ${
                            affiliationType === "institute"
                              ? "bg-[#0a2540] text-white border-[#0a2540]"
                              : "bg-slate-50 text-slate-700 border-slate-200"
                          }`}
                        >
                          Attached to Hospital / Medical College
                        </button>
                        <button
                          type="button"
                          onClick={() => setAffiliationType("independent")}
                          className={`p-3.5 rounded-xl border text-left text-sm font-bold transition cursor-pointer ${
                            affiliationType === "independent"
                              ? "bg-[#0a2540] text-white border-[#0a2540]"
                              : "bg-slate-50 text-slate-700 border-slate-200"
                          }`}
                        >
                          Independent Doctor / Own Clinic
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {affiliationType === "institute" ? (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Institute / Hospital Name
                          </label>
                          <select
                            value={institutionSlug}
                            onChange={(e) => setInstitutionSlug(e.target.value)}
                            className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-800"
                          >
                            <option value="vimsar">VIMSAR, Burla</option>
                            <option value="kishori-global">Kishori Global Hospital, Bargarh</option>
                            <option value="other">Other Medical College / Hospital</option>
                          </select>
                          {institutionSlug === "other" && (
                            <input
                              type="text"
                              required
                              value={customInstitute}
                              onChange={(e) => setCustomInstitute(e.target.value)}
                              placeholder="Enter Hospital / College Name"
                              className="w-full mt-2 px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm"
                            />
                          )}
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Clinic / Chamber Name
                          </label>
                          <input
                            type="text"
                            value={formState.clinicName}
                            onChange={(e) => setFormState({ ...formState, clinicName: e.target.value })}
                            placeholder="e.g. Swasthya Care Clinic"
                            className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Position / Role
                        </label>
                        <select
                          value={memberRole}
                          onChange={(e) => setMemberRole(e.target.value)}
                          className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-800"
                        >
                          <option value="faculty">Faculty (Prof / Assoc / Asst Prof)</option>
                          <option value="sr">Senior Resident (SR)</option>
                          <option value="pg-1">PG Student — 1st Year</option>
                          <option value="pg-2">PG Student — 2nd Year</option>
                          <option value="pg-3">PG Student — 3rd Year</option>
                          <option value="consultant">Consultant / Independent Doctor</option>
                          <option value="alumni">Alumni Specialist</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {role === "doctor" ? "Doctor Full Name *" : "Facility / Contact Name *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.name}
                      onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                      placeholder={role === "doctor" ? "Dr. Ramesh Kumar Sahu" : "Care Hospital"}
                      className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      WhatsApp / Mobile Number * <span className="text-slate-400 font-normal">(kept private)</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={formState.phone}
                      onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {role === "doctor" ? "Department / Specialty *" : "Services Provided *"}
                    </label>
                    {role === "doctor" ? (
                      <select
                        value={formState.specialization}
                        onChange={(e) => setFormState({ ...formState, specialization: e.target.value })}
                        className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-800"
                      >
                        {SPECIALTIES.map((sp) => (
                          <option key={sp} value={sp}>
                            {sp}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        value={formState.specialization}
                        onChange={(e) => setFormState({ ...formState, specialization: e.target.value })}
                        placeholder="e.g. Pathology, 24/7 Pharmacy"
                        className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">City / District *</label>
                    <input
                      type="text"
                      required
                      value={formState.city}
                      onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                      placeholder="Sambalpur / Bargarh / Bhubaneswar"
                      className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <Link href="/join" className="text-slate-600 font-bold hover:text-[#0a2540] text-sm">
                    &larr; Back to Categories
                  </Link>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto bg-[#0f766e] hover:bg-teal-700 text-white font-bold text-sm py-3.5 px-7 rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {submitting
                      ? "Creating Profile..."
                      : role === "doctor"
                      ? "Create Profile & Open Dashboard"
                      : "Submit Registration"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-center pt-2">
                  <a
                    href="https://wa.me/917683811120?text=Hello%20DehaPa%20Desk%2C%20I%20would%20like%20to%20register%20my%20doctor%20profile."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-[#0f766e] hover:underline"
                  >
                    Too busy? Send your Photo &amp; CV directly on WhatsApp (+91 7683811120) &rarr;
                  </a>
                </div>
              </form>
            ) : (
              <div className="py-10 text-center">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black text-[#0a2540] mb-2">Registration Submitted!</h3>
                <p className="text-slate-600 text-sm max-w-md mx-auto mb-6">
                  Thank you for joining DehaPa.com. Our team will verify your details and publish your listing shortly.
                </p>
                <Link
                  href="/"
                  className="inline-block bg-[#0a2540] hover:bg-slate-800 text-white font-bold text-sm py-3 px-6 rounded-xl"
                >
                  Return to Homepage
                </Link>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export default function JoinV2Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="w-12 h-12 border-4 border-[#0f766e] border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <JoinV2Content />
    </Suspense>
  );
}
