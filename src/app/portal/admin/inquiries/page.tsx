"use client";

import React, { useEffect, useState } from "react";
import { db, auth } from "@/lib/firebase";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { collection, query, orderBy, getDocs, getDoc, setDoc, doc, updateDoc } from "firebase/firestore";
import { MessageSquare, CheckCircle2, Clock, Video, UploadCloud } from "lucide-react";
import seedDoctors from "@/data/seed_doctors.json";

interface Inquiry {
  id: string;
  providerId: string;
  providerName: string;
  providerType: string;
  patientName: string;
  patientPhone: string;
  patientCity?: string;
  inquiryType: string;
  message: string;
  status: string;
}

export default function AdminInquiriesPage() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");

  const syncSeedDoctors = async () => {
    setSyncing(true);
    setSyncMsg("Checking Firebase authorization...");
    let created = 0;
    let merged = 0;
    let preserved = 0;
    try {
      if (!auth.currentUser) {
        setSyncMsg("Please sign in with Google in the popup to authorize Firestore sync...");
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      }
      setSyncMsg("Syncing 227 doctors to Firestore...");
      for (const d of seedDoctors as any[]) {
        const ref = doc(db, "directory", d.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, d);
          created++;
        } else {
          const ex = snap.data() || {};
          const slugs = Array.from(new Set([...(ex.hospitalSlugs || []), ...(d.hospitalSlugs || [])]));
          if (ex.verifiedByDoctor === true) {
            await setDoc(ref, { hospitalSlugs: slugs }, { merge: true });
            preserved++;
          } else {
            await setDoc(ref, { ...d, hospitalSlugs: slugs }, { merge: true });
            merged++;
          }
        }
      }
      setSyncMsg(`Done! Created: ${created}, Updated: ${merged}, Preserved Verified: ${preserved}`);
    } catch (e: any) {
      console.error("Sync failed:", e);
      setSyncMsg(`Sync error: ${e?.message || "Check Firestore permissions / Admin login"}`);
    } finally {
      setSyncing(false);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "dehapa_inquiries"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Inquiry, "id">) })));
    } catch (e) {
      console.error("Failed to load inquiries:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markStatus = async (id: string, status: string) => {
    await updateDoc(doc(db, "dehapa_inquiries", id), { status });
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status } : it)));
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-black text-[#0a2540]">DehaPa Admin-First Inquiry Inbox</h1>
          <p className="text-sm text-slate-600">All patient inquiries &amp; paid consult requests arrive here first.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={syncSeedDoctors}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 bg-[#0f766e] hover:bg-teal-700 text-white font-bold text-sm px-4 py-2 rounded-xl disabled:opacity-60"
          >
            <UploadCloud className="w-4 h-4" />
            {syncing ? "Syncing..." : "Sync 227 Doctors to Firebase"}
          </button>
          <button onClick={load} className="bg-[#0a2540] text-[#f6df8d] font-bold text-sm px-4 py-2 rounded-xl">
            Refresh
          </button>
        </div>
      </div>

      {syncMsg && (
        <div className="bg-teal-50 border border-[#0f766e] text-[#0a2540] text-sm font-bold rounded-xl px-4 py-3 mb-4">
          {syncMsg}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-600">Loading inquiries...</div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-600">
          No patient inquiries yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((it) => (
            <div key={it.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    it.inquiryType === "paid_video" ? "bg-amber-100 text-amber-900" : "bg-teal-50 text-[#0f766e]"
                  }`}>
                    {it.inquiryType === "paid_video" ? <Video className="w-3.5 h-3.5" /> : <MessageSquare className="w-3.5 h-3.5" />}
                    {it.inquiryType === "paid_video" ? "Paid Video / Chat Request" : "Free Helpdesk Inquiry"}
                  </span>
                  <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {it.status}
                  </span>
                </div>
                <div className="font-bold text-slate-900 text-base">
                  {it.patientName} ({it.patientPhone}) &bull; {it.patientCity || "Odisha"}
                </div>
                <div className="text-xs font-semibold text-[#0f766e]">
                  For: {it.providerName} ({it.providerType})
                </div>
                <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3 mt-2">{it.message}</p>
              </div>

              <div className="flex md:flex-col gap-2 justify-end flex-shrink-0">
                <button
                  onClick={() => markStatus(it.id, "routed")}
                  className="inline-flex items-center gap-1.5 bg-[#0f766e] text-white text-xs font-bold px-3 py-2 rounded-lg"
                >
                  <Clock className="w-3.5 h-3.5" /> Mark Routed
                </button>
                <button
                  onClick={() => markStatus(it.id, "resolved")}
                  className="inline-flex items-center gap-1.5 bg-[#0a2540] text-[#f6df8d] text-xs font-bold px-3 py-2 rounded-lg"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
