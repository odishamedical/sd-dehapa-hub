"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  BookOpen,
  Stethoscope,
  ArrowRight,
  FlaskConical,
  AlertTriangle,
  HeartPulse,
  Sparkles,
  X,
} from "lucide-react";
import { V3SubNav, V3MobileBottomNav } from "@/components/v3/V3SubNav";
import { V3_CONDITION_GUIDES } from "@/data/v3Conditions";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function V3ConditionsDirectoryPage() {
  const [selectedLetter, setSelectedLetter] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const availableLetters = useMemo(() => {
    return new Set(V3_CONDITION_GUIDES.map((c) => c.letter.toUpperCase()));
  }, []);

  const categories = useMemo(() => {
    return Array.from(new Set(V3_CONDITION_GUIDES.map((c) => c.category))).sort();
  }, []);

  const filteredConditions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return V3_CONDITION_GUIDES.filter((c) => {
      if (selectedLetter !== "ALL" && c.letter.toUpperCase() !== selectedLetter) {
        return false;
      }
      if (selectedCategory !== "ALL" && c.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.localName && c.localName.toLowerCase().includes(q)) ||
        c.category.toLowerCase().includes(q) ||
        c.atAGlance.toLowerCase().includes(q) ||
        c.symptoms.some((s) => s.toLowerCase().includes(q))
      );
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [selectedLetter, selectedCategory, searchQuery]);

  const resetFilters = () => {
    setSelectedLetter("ALL");
    setSelectedCategory("ALL");
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#092B4C] pb-20 lg:pb-12">
      <V3SubNav
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Health Library", href: "/v3/guides" },
          { label: "A–Z Condition Guides" },
        ]}
      />

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#092B4C] via-[#0B3B66] to-[#074E78] text-white border-b border-[#D6E7F3]/20">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-[#7CE8DF]">
                <HeartPulse className="w-3.5 h-3.5" />
                DEHAPA CLINICAL REFERENCE • INDIA EDITION
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight">
                A–Z Health Condition Guides
              </h1>
              <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                Doctor-reviewed Indian patient guides covering symptoms, causes, diagnostic tests with approximate{" "}
                <span className="font-bold text-white">INR (₹) costs</span>, home care,{" "}
                <span className="font-bold text-[#FFD6D6]">108 emergency red flags</span>, and direct specialist links.
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-3">
              <Link
                href="/v3/guides"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs sm:text-sm font-bold text-white transition"
              >
                <BookOpen className="w-4 h-4 text-[#7CE8DF]" />
                All 17 Medical Books
              </Link>
              <Link
                href="/v3/doctors"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00A99D] hover:bg-[#009488] text-xs sm:text-sm font-bold text-white shadow-sm transition"
              >
                <Stethoscope className="w-4 h-4" />
                Find a Specialist
              </Link>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-6 max-w-2xl">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conditions, symptoms, or local names (e.g. Diabetes, Dengue, BP, Jaundice)..."
                className="w-full pl-11 pr-10 py-3 rounded-xl bg-white text-[#092B4C] placeholder:text-slate-400 text-sm font-medium shadow-md focus:outline-none focus:ring-2 focus:ring-[#00A99D]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#092B4C]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* A-Z Alphabet Filter Bar */}
        <section className="bg-white rounded-2xl border border-[#D6E7F3] p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#092B4C] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00A99D]" />
              Browse Conditions A–Z
            </h2>
            {(selectedLetter !== "ALL" || selectedCategory !== "ALL" || searchQuery) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-[#0878D1] hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedLetter("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                selectedLetter === "ALL"
                  ? "bg-[#092B4C] text-white shadow-sm"
                  : "bg-[#F3F8FC] text-[#092B4C] hover:bg-[#E2EFFA]"
              }`}
            >
              All ({V3_CONDITION_GUIDES.length})
            </button>
            {ALPHABET.map((letter) => {
              const hasItems = availableLetters.has(letter);
              const isActive = selectedLetter === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={!hasItems}
                  onClick={() => setSelectedLetter(letter)}
                  className={`w-8 h-8 rounded-lg text-xs font-extrabold transition flex items-center justify-center ${
                    isActive
                      ? "bg-[#0878D1] text-white shadow-sm"
                      : hasItems
                      ? "bg-[#F3F8FC] text-[#092B4C] hover:bg-[#E2EFFA]"
                      : "bg-slate-50 text-slate-300 cursor-not-allowed"
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6F0F8]">
            <span className="text-xs font-bold text-slate-500 mr-1">Specialty:</span>
            <button
              type="button"
              onClick={() => setSelectedCategory("ALL")}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                selectedCategory === "ALL"
                  ? "bg-[#00A99D] text-white"
                  : "bg-[#F3F8FC] text-[#092B4C] hover:bg-[#E2EFFA]"
              }`}
            >
              All Specialties
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  selectedCategory === cat
                    ? "bg-[#00A99D] text-white"
                    : "bg-[#F3F8FC] text-[#092B4C] hover:bg-[#E2EFFA]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Results Count */}
        <div className="flex items-center justify-between text-xs sm:text-sm text-slate-600 font-semibold px-1">
          <span>
            Showing <strong className="text-[#092B4C]">{filteredConditions.length}</strong> of{" "}
            {V3_CONDITION_GUIDES.length} verified Indian condition guides
          </span>
          <Link href="/v3/diagnostics" className="text-[#0878D1] font-bold hover:underline flex items-center gap-1">
            <FlaskConical className="w-3.5 h-3.5" />
            Compare Diagnostic Test Prices
          </Link>
        </div>

        {/* Condition Cards Grid */}
        {filteredConditions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D6E7F3] p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#092B4C]">
              No condition guides matched your filter.
            </p>
            <p className="text-sm text-slate-600">
              Try clearing your search or selecting &ldquo;All&rdquo; to browse all {V3_CONDITION_GUIDES.length} conditions.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-[#0878D1] text-white text-xs font-bold hover:bg-[#0665B2] transition"
            >
              Show All Conditions
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredConditions.map((cond) => (
              <Link
                key={cond.slug}
                href={`/v3/conditions/${cond.slug}`}
                className="group bg-white rounded-2xl border border-[#D6E7F3] hover:border-[#0878D1] p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#E8F4FD] text-[#0878D1]">
                      {cond.category}
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-[#F3F8FC] border border-[#D6E7F3] flex items-center justify-center text-xs font-black text-[#092B4C] shrink-0">
                      {cond.letter}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base sm:text-lg font-black text-[#092B4C] group-hover:text-[#0878D1] transition leading-snug">
                      {cond.name}
                    </h3>
                    {cond.localName && (
                      <p className="text-xs font-semibold text-[#00A99D] mt-0.5">
                        {cond.localName}
                      </p>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {cond.atAGlance}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#EBF3FA] flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                    {cond.tests.length} Tests • {cond.redFlags.length} Red Flags
                  </span>
                  <span className="text-[#0878D1] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition">
                    Read Guide <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </section>
        )}
      </main>

      <V3MobileBottomNav />
    </div>
  );
}
