import React from "react";
import { Metadata } from "next";
import { INSTITUTIONS } from "@/data/institutions";
import { getAllApprovedDirectoryItems } from "@/lib/server-db";
import InstitutionDirectoryView from "@/components/views/InstitutionDirectoryView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "VIMSAR Burla — Faculty, Alumni & Scholars Directory | DehaPa.com",
  description: INSTITUTIONS.vimsar.tagline,
};

export default async function VimsarDirectoryPage() {
  const inst = INSTITUTIONS.vimsar;
  const allItems = await getAllApprovedDirectoryItems();
  const members = allItems.filter((item) => {
    const itemSlug = (item.institutionSlug || "").toLowerCase();
    const itemInst = (item.institution || "").toLowerCase();
    const slugs = Array.isArray(item.hospitalSlugs) ? item.hospitalSlugs : [];
    return itemSlug === "vimsar" || itemInst.includes("vimsar") || slugs.includes("vimsar");
  });

  return <InstitutionDirectoryView institution={inst} members={members} />;
}
