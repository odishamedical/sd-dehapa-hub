"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, collection, query, where, getDocs, serverTimestamp } from "firebase/firestore";
import { Video, FileText, Power, IndianRupee, CheckCircle2, Save, ExternalLink, Plus, Trash2 } from "lucide-react";

interface HospitalAttachment {
  entitySlug: string;
  entityName: string;
  role: string;
  opdDays: string;
}

interface QueueItem {
  id: string;
  patientName: string;
  patientCity?: string;
  message: string;
  inquiryType: string;
  status: string;
}

export default function DoctorExpressDashboardPage() {
  const [doctorSlug, setDoctorSlug] = useState("dr-pyarilal-tripathy");
  const [doctorName, setDoctorName] = useState("Dr. Pyarilal Tripathy");
  const [isOnline, setIsOnline] = useState(true);
  const [inClinicFee, setInClinicFee] = useState("500");
  const [videoFee, setVideoFee] = useState("499");
  const [chatFee, setChatFee] = useState("199");
  const [opdTimings, setOpdTimings] = useState("");
  const [qualification, setQualification] = useState("");
  const [educationalInstitute, setEducationalInstitute] = useState("");
  const [currentHospital, setCurrentHospital] = useState("");
  const [city, setCity] = useState("");
  const [experience, setExperience] = useState("");
  const [medicalRegNo, setMedicalRegNo] = useState("");
  const [specialServices, setSpecialServices] = useState("");
  const [about, setAbout] = useState("");
  const [publications, setPublications] = useState("");
  const [attachments, setAttachments] = useState<HospitalAttachment[]>([]);
  const [newHospitalSlug, setNewHospitalSlug] = useState("vimsar");
  const [newCustomHospital, setNewCustomHospital] = useState("");
  const [newAttachmentRole, setNewAttachmentRole] = useState("Consultant / Specialist");
  const [newAttachmentOpd, setNewAttachmentOpd] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    const savedSlug = localStorage.getItem("sd_doctor_slug");
    const savedName = localStorage.getItem("sd_doctor_name");
    const activeSlug = savedSlug || "dr-pyarilal-tripathy";
    if (savedSlug) setDoctorSlug(savedSlug);
    if (savedName) setDoctorName(savedName);

    const loadProfileAndQueue = async () => {
      try {
        const snap = await getDoc(doc(db, "directory", activeSlug));
        if (snap.exists()) {
          const d = snap.data() as any;
          if (d.name) setDoctorName(d.name);
          if (d.videoFee) setVideoFee(String(d.videoFee));
          if (d.chatFee) setChatFee(String(d.chatFee));
          if (d.inClinicFee) setInClinicFee(String(d.inClinicFee));
          if (typeof d.onlineForVideo === "boolean") setIsOnline(d.onlineForVideo);
          if (d.opdTimings || d.opdSchedule) setOpdTimings(d.opdTimings || d.opdSchedule);
          if (d.qualification) setQualification(d.qualification);
          if (d.educationalInstitute) setEducationalInstitute(d.educationalInstitute);
          if (d.currentHospital || d.institution) setCurrentHospital(d.currentHospital || d.institution);
          if (d.city) setCity(d.city);
          if (d.experience) setExperience(d.experience);
          if (d.medicalRegNo) setMedicalRegNo(d.medicalRegNo);
          if (Array.isArray(d.specialties)) setSpecialServices(d.specialties.join(", "));
          if (d.about) setAbout(d.about);
          if (d.publications) setPublications(d.publications);
          if (Array.isArray(d.affiliations)) setAttachments(d.affiliations);
        }
      } catch (e) {
        console.error("Profile fetch error:", e);
      }

      try {
        const q = query(collection(db, "dehapa_inquiries"), where("inquiryType", "==", "paid_video"));
        const snap = await getDocs(q);
        setQueue(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QueueItem, "id">) })));
      } catch (e) {
        console.error("Queue fetch error:", e);
      }
    };
    loadProfileAndQueue();
  }, []);

  const addAttachment = () => {
    const nameMap: Record<string, string> = {
      vimsar: "VIMSAR, Burla",
      "kishori-global": "Kishori Global Hospital, Bargarh",
    };
    const entityName =
      newHospitalSlug === "other"
        ? newCustomHospital.trim() || "Private Clinic / Hospital"
        : nameMap[newHospitalSlug] || newHospitalSlug;
    const entitySlug = newHospitalSlug === "other" ? "" : newHospitalSlug;
    setAttachments((prev) => [
      ...prev,
      {
        entitySlug,
        entityName,
        role: newAttachmentRole,
        opdDays: newAttachmentOpd.trim() || "As per OPD Schedule",
      },
    ]);
    setNewCustomHospital("");
    setNewAttachmentOpd("");
  };

  const removeAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const saveFullProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg("");
    try {
      const specialtiesArray = specialServices
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const hospitalSlugs = Array.from(
        new Set(attachments.map((a) => a.entitySlug).filter(Boolean))
      );
      await setDoc(
        doc(db, "directory", doctorSlug),
        {
          name: doctorName,
          inClinicFee,
          videoFee,
          chatFee,
          offersPhysical: true,
          offersDigital: true,
          opdTimings,
          opdSchedule: opdTimings,
          qualification,
          educationalInstitute,
          currentHospital,
          city,
          experience,
          medicalRegNo,
          specialties: specialtiesArray,
          about,
          publications,
          affiliations: attachments,
          hospitalSlugs,
          verifiedByDoctor: true,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setProfileMsg("Saved! Your public DehaPa profile is updated.");
    } catch (err: any) {
      setProfileMsg(`Save failed: ${err?.message || "Please ensure you are signed in."}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleOnline = async () => {
    const next = !isOnline;
    setIsOnline(next);
    setSavingStatus(true);
    try {
      await setDoc(
        doc(db, "directory", doctorSlug),
        {
          onlineForVideo: next,
          videoFee,
          chatFee,
        },
        { merge: true }
      );
    } catch (e) {
      console.error("Failed to sync online status:", e);
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8 max-w-7xl mx-auto">
      {/* Top Express Bar */}
      <div className="bg-[#0a2540] text-white border-2 border-[#d4af37] rounded-2xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 shadow-md">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#f6df8d]">
            DEHAPA.COM &bull; 30-SECOND DOCTOR EXPRESS MODE
          </div>
          <h1 className="text-xl md:text-2xl font-black text-white mt-0.5">{doctorName}</h1>
          <p className="text-xs text-slate-200">
            Instant availability toggle &bull; Admin-screened paid consultations only
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-900/70 border border-[#d4af37]/60 rounded-xl px-3 py-2 text-xs">
            <IndianRupee className="w-3.5 h-3.5 text-[#f6df8d]" />
            <span>Video:</span>
            <input
              type="text"
              value={videoFee}
              onChange={(e) => setVideoFee(e.target.value)}
              className="w-12 bg-white text-slate-900 font-bold rounded px-1.5 py-0.5 text-center"
            />
            <span>Chat:</span>
            <input
              type="text"
              value={chatFee}
              onChange={(e) => setChatFee(e.target.value)}
              className="w-12 bg-white text-slate-900 font-bold rounded px-1.5 py-0.5 text-center"
            />
          </div>

          <button
            type="button"
            onClick={toggleOnline}
            disabled={savingStatus}
            className={`inline-flex items-center gap-2 font-black text-sm px-5 py-2.5 rounded-full transition ${
              isOnline
                ? "bg-emerald-400 text-slate-950 hover:bg-emerald-300"
                : "bg-slate-200 text-slate-900 hover:bg-slate-300"
            }`}
          >
            <Power className="w-4 h-4" />
            {isOnline ? "● ONLINE FOR VIDEO: ON" : "OFFLINE (TAP TO GO LIVE)"}
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-black text-[#0a2540]">
              Today&rsquo;s Paid Patient Queue ({queue.length})
            </h2>
            <span className="text-xs font-bold text-[#0f766e] bg-teal-50 px-3 py-1 rounded-full">
              Pre-Screened by DehaPa
            </span>
          </div>

          {queue.length === 0 ? (
            <div className="border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-600 text-sm">
              No paid video requests in queue yet. Keep <strong>ONLINE FOR VIDEO: ON</strong> to receive instant patient bookings.
            </div>
          ) : (
            <div className="space-y-3">
              {queue.map((q) => (
                <div
                  key={q.id}
                  className="border border-slate-200 border-l-4 border-l-[#0f766e] rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {q.patientName} &bull; {q.patientCity || "Odisha"}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{q.message}</p>
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold px-2 py-0.5 rounded-full mt-2">
                      <CheckCircle2 className="w-3 h-3" /> {q.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Link
                      href={`/consultation/${q.id}`}
                      className="inline-flex items-center gap-1.5 bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl"
                    >
                      <Video className="w-3.5 h-3.5" /> Join Video Call
                    </Link>
                    <Link
                      href="/doctor/prescription-pad"
                      className="inline-flex items-center gap-1.5 bg-[#0a2540] text-[#f6df8d] text-xs font-bold px-4 py-2.5 rounded-xl"
                    >
                      <FileText className="w-3.5 h-3.5" /> Write Rx
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Summary & AdSense Slot */}
        <div className="space-y-5">
          <div className="bg-[#0a2540] text-white rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-bold uppercase text-[#f6df8d]">CONSULTATION RATES</div>
            <div className="text-2xl font-black mt-1">₹{videoFee} Video / ₹{chatFee} Chat</div>
            <p className="text-xs text-slate-300 mt-2">
              Payments collected via Razorpay / UPI before consultation starts.
            </p>
          </div>

          <div className="bg-amber-50 border-2 border-dashed border-amber-400 rounded-2xl p-6 text-center text-amber-900">
            <div className="text-xs font-black uppercase tracking-wider">
              GOOGLE ADSENSE / PARTNER SLOT (300&times;250)
            </div>
            <p className="text-xs mt-1 text-amber-800">
              Reserved for Diagnostic Labs, Pharma Partners, or AdSense
            </p>
          </div>
        </div>
      </div>

      {/* Self-Service Doctor Profile Editor */}
      <section className="mt-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-black text-[#0a2540]">
              Update My Public Profile &amp; Credentials
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Edit consultation fees, OPD timings, educational institute, special services, and publications anytime.
            </p>
          </div>
          <Link
            href={`/doctor/${doctorSlug}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f766e] hover:text-[#0a2540] border border-teal-200 bg-teal-50 px-3.5 py-2 rounded-xl"
          >
            View My Public Profile <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        <form onSubmit={saveFullProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">In-Clinic / OPD Fee (₹)</label>
              <input
                type="text"
                value={inClinicFee}
                onChange={(e) => setInClinicFee(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Video Consult Fee (₹)</label>
              <input
                type="text"
                value={videoFee}
                onChange={(e) => setVideoFee(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Chat Consult Fee (₹)</label>
              <input
                type="text"
                value={chatFee}
                onChange={(e) => setChatFee(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">OPD Days &amp; Timings</label>
              <input
                type="text"
                value={opdTimings}
                onChange={(e) => setOpdTimings(e.target.value)}
                placeholder="e.g. Mon–Sat • 9:00 AM – 1:00 PM & 6:00 PM – 8:00 PM"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Qualifications / Degrees</label>
              <input
                type="text"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                placeholder="e.g. MBBS, MD (General Medicine)"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Educational Institute / Medical College</label>
              <input
                type="text"
                value={educationalInstitute}
                onChange={(e) => setEducationalInstitute(e.target.value)}
                placeholder="e.g. VIMSAR, Burla / SCB Medical College"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Current Hospital / Clinic &amp; City</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={currentHospital}
                  onChange={(e) => setCurrentHospital(e.target.value)}
                  placeholder="Hospital / Clinic"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">NMC / State Medical Reg. No.</label>
              <input
                type="text"
                value={medicalRegNo}
                onChange={(e) => setMedicalRegNo(e.target.value)}
                placeholder="e.g. OCMR-12345"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Years of Experience</label>
              <input
                type="text"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="e.g. 12+ Years"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Special Services / Procedures <span className="text-slate-400 font-normal">(comma-separated)</span>
            </label>
            <input
              type="text"
              value={specialServices}
              onChange={(e) => setSpecialServices(e.target.value)}
              placeholder="e.g. Diabetes Management, Hypertension, Echocardiography, Preventive Care"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">About / Clinical Bio</label>
              <textarea
                rows={3}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Write a brief introduction for patients..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Publications, Research &amp; Books</label>
              <textarea
                rows={3}
                value={publications}
                onChange={(e) => setPublications(e.target.value)}
                placeholder="List research papers, journal articles, or authored books..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Hospital / Medical College / Clinic Attachments
            </label>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              {attachments.length > 0 && (
                <div className="space-y-2">
                  {attachments.map((att, idx) => (
                    <div
                      key={`${att.entityName}-${idx}`}
                      className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#0a2540]">{att.entityName}</span>
                        <span className="text-slate-500"> &bull; {att.role} &bull; {att.opdDays}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAttachment(idx)}
                        className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                        aria-label="Remove attachment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <select
                  value={newHospitalSlug}
                  onChange={(e) => setNewHospitalSlug(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                >
                  <option value="vimsar">VIMSAR, Burla</option>
                  <option value="kishori-global">Kishori Global Hospital</option>
                  <option value="other">Other Hospital / Own Clinic</option>
                </select>
                {newHospitalSlug === "other" && (
                  <input
                    type="text"
                    value={newCustomHospital}
                    onChange={(e) => setNewCustomHospital(e.target.value)}
                    placeholder="Hospital / Clinic Name"
                    className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                )}
                <select
                  value={newAttachmentRole}
                  onChange={(e) => setNewAttachmentRole(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                >
                  <option value="Consultant / Specialist">Consultant / Specialist</option>
                  <option value="Faculty (Prof / Assoc / Asst)">Faculty (Prof / Assoc / Asst)</option>
                  <option value="Senior Resident (SR)">Senior Resident (SR)</option>
                  <option value="PG Resident (1st/2nd/3rd Yr)">PG Resident (1st/2nd/3rd Yr)</option>
                  <option value="Visiting Specialist">Visiting Specialist</option>
                  <option value="Alumni Specialist">Alumni Specialist</option>
                </select>
                <input
                  type="text"
                  value={newAttachmentOpd}
                  onChange={(e) => setNewAttachmentOpd(e.target.value)}
                  placeholder="OPD Days (e.g. Mon, Wed 10–2)"
                  className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                />
                <button
                  type="button"
                  onClick={addAttachment}
                  className="inline-flex items-center justify-center gap-1 bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-bold px-3 py-2 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Attachment
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {profileMsg ? (
              <span className="text-xs font-bold text-[#0f766e]">{profileMsg}</span>
            ) : (
              <span className="text-xs text-slate-500">Changes update your live DehaPa directory listing immediately.</span>
            )}
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 bg-[#0a2540] hover:bg-[#0f766e] text-white font-bold text-sm px-6 py-3 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? "Saving..." : "Save All Profile Details"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
