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
  const [featuredIds, setFeaturedIds] = useState<string[]>([]);
  const [featuredMode, setFeaturedMode] = useState<"pinned_plus_random" | "featured_only">("pinned_plus_random");
  const [shuffleOrder, setShuffleOrder] = useState<boolean>(true);
  const [docSearch, setDocSearch] = useState("");
  const [savingFeatured, setSavingFeatured] = useState(false);
  const [featuredMsg, setFeaturedMsg] = useState("");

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
    getDoc(doc(db, "page_layouts", "v3_home"))
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data?.featuredDoctorIds)) {
            setFeaturedIds(data.featuredDoctorIds);
          }
          if (data?.featuredMode === "featured_only" || data?.featuredMode === "pinned_plus_random") {
            setFeaturedMode(data.featuredMode);
          }
          if (typeof data?.shuffleOrder === "boolean") {
            setShuffleOrder(data.shuffleOrder);
          }
        } else {
          const defaults = (seedDoctors as any[])
            .filter((d) => d.image && d.image !== "/images/doctor.png")
            .slice(0, 6)
            .map((d) => d.id);
          setFeaturedIds(defaults);
        }
      })
      .catch(() => {});
  }, []);

  const toggleFeatured = (id: string) => {
    setFeaturedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 18) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const saveFeaturedDoctors = async () => {
    setSavingFeatured(true);
    setFeaturedMsg("");
    try {
      if (!auth.currentUser) {
        await signInWithPopup(auth, new GoogleAuthProvider());
      }
      await setDoc(
        doc(db, "page_layouts", "v3_home"),
        { featuredDoctorIds: featuredIds, featuredMode, shuffleOrder },
        { merge: true }
      );
      setFeaturedMsg(`Saved! ${featuredIds.length} featured doctor(s) & rotation settings updated for /v3.`);
    } catch (e: any) {
      setFeaturedMsg(`Error: ${e?.message || "Sign in required"}`);
    } finally {
      setSavingFeatured(false);
    }
  };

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
      {/* Homepage Featured Doctors Group Manager (Up to 18 Slots for /v3) */}
      <section className="mt-10 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-black text-[#0a2540]">
              Homepage Featured Doctors Group ({featuredIds.length}/18 Selected for /v3)
            </h2>
            <p className="text-xs text-slate-600">
              Build your featured doctor group for /v3. Visitors see auto-scrolling cards every 15s with optional random rotation.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {featuredIds.length > 0 && (
              <button
                type="button"
                onClick={() => setFeaturedIds([])}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-2.5 rounded-xl cursor-pointer"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={saveFeaturedDoctors}
              disabled={savingFeatured}
              className="bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
            >
              {savingFeatured ? "Saving..." : "Save Featured Group"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <label className="flex items-center gap-2 font-semibold text-slate-700">
            <span>Display Mode:</span>
            <select
              value={featuredMode}
              onChange={(e) => setFeaturedMode(e.target.value as "pinned_plus_random" | "featured_only")}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-[#0a2540]"
            >
              <option value="pinned_plus_random">Featured Group First + Random Real-Photo Doctors</option>
              <option value="featured_only">Show Only Selected Featured Group</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer ml-auto">
            <input
              type="checkbox"
              checked={shuffleOrder}
              onChange={(e) => setShuffleOrder(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Randomize order on each page visit</span>
          </label>
        </div>

        {featuredMsg && (
          <div className="mb-3 p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs font-bold text-[#0f766e]">
            {featuredMsg}
          </div>
        )}

        <input
          type="text"
          value={docSearch}
          onChange={(e) => setDocSearch(e.target.value)}
          placeholder="Filter doctors by name or specialty..."
          className="w-full max-w-md px-3.5 py-2 border border-slate-300 rounded-xl text-xs mb-4"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
          {(seedDoctors as any[])
            .filter((d) =>
              `${d.name} ${d.subCategory || ""}`.toLowerCase().includes(docSearch.trim().toLowerCase())
            )
            .slice(0, 48)
            .map((d) => {
              const selected = featuredIds.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleFeatured(d.id)}
                  className={`p-2.5 rounded-xl border text-left text-xs transition flex items-center justify-between gap-2 cursor-pointer ${
                    selected
                      ? "bg-[#0a2540] text-white border-[#0a2540]"
                      : "bg-slate-50 text-slate-800 border-slate-200 hover:border-[#0f766e]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">{d.name}</div>
                    <div className={`text-[11px] truncate ${selected ? "text-[#f6df8d]" : "text-slate-500"}`}>
                      {d.subCategory}
                    </div>
                  </div>
                  <span className="text-[10px] font-black uppercase shrink-0">
                    {selected ? "✓ Shown" : "+ Pick"}
                  </span>
                </button>
              );
            })}
        </div>
      </section>
    </main>
  );
}
