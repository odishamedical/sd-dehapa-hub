import React from "react";
import { Metadata } from "next";
import { getAllApprovedDirectoryItems } from "@/lib/server-db";
import seedDoctors from "@/data/seed_doctors.json";
import DoctorsSearchClient from "@/components/search/DoctorsSearchClient";
import { getRealPhotoUrl } from "@/lib/avatar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Find Verified Doctors & Specialists | DehaPa.com",
  description: "Search 227+ verified doctors, super-specialists, and hospital faculty across Odisha and India.",
};

export default async function DoctorsDirectoryHub() {
  const liveItems = await getAllApprovedDirectoryItems();
  const liveDocs = liveItems.filter(
    (d) => (d.category || "").toLowerCase() === "doctor" || (d.type || "").toLowerCase() === "doctor"
  );

  // Merge with seed_doctors so search is never empty even during cold start
  const byId = new Map<string, any>();
  (seedDoctors as any[]).forEach((d) => {
    byId.set(d.id, {
      id: d.id,
      name: d.name,
      specialty: d.subCategory || d.department || "Specialist",
      tier: d.doctorTier || "",
      rating: String(d.rating || "4.8"),
      city: d.city || "Odisha",
      hospital: d.hospitalSlugs?.includes("vimsar") ? "VIMSAR, Burla" : "Kishori Global Hospital",
      image: getRealPhotoUrl(d.image),
    });
  });

  liveDocs.forEach((d) => {
    byId.set(d.id, {
      id: d.id,
      name: d.name,
      specialty: d.department || d.subtitle || "Specialist",
      tier: d.role || "",
      rating: String(d.rating || "4.8"),
      city: d.district || d.location || "Odisha",
      hospital: d.currentHospital || d.institution || "",
      image: getRealPhotoUrl(d.profileImage),
    });
  });

  const sortedDoctors = Array.from(byId.values()).sort((a, b) => {
    const pa = a.image ? 1 : 0;
    const pb = b.image ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return a.name.localeCompare(b.name);
  });

  return <DoctorsSearchClient initialDoctors={sortedDoctors} />;
}
