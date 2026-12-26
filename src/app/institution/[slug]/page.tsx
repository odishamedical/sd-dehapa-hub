import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { INSTITUTIONS } from "@/data/institutions";
import { getAllApprovedDirectoryItems } from "@/lib/server-db";
import InstitutionDirectoryView from "@/components/views/InstitutionDirectoryView";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const inst = INSTITUTIONS[slug.toLowerCase()];
  if (!inst) {
    return { title: "Institution Directory | DehaPa.com" };
  }
  return {
    title: `${inst.shortName} Faculty, Alumni & Scholars Directory | DehaPa.com`,
    description: inst.tagline,
  };
}

export default async function InstitutionDirectoryPage({ params }: PageProps) {
  const { slug } = await params;
  const key = slug.toLowerCase();
  const inst = INSTITUTIONS[key];
  if (!inst) {
    notFound();
  }

  const allItems = await getAllApprovedDirectoryItems();
  const members = allItems.filter((item) => {
    const itemSlug = (item.institutionSlug || "").toLowerCase();
    const itemInst = (item.institution || "").toLowerCase();
    return (
      itemSlug === key ||
      itemInst.includes(key) ||
      itemInst.includes(inst.shortName.toLowerCase())
    );
  });

  return <InstitutionDirectoryView institution={inst} members={members} />;
}
