"use client";

import React from "react";
import Link from "next/link";
import {
  Stethoscope,
  Building2,
  LayoutGrid,
  FlaskConical,
  Video,
  Ambulance,
  Home,
  User,
  ChevronRight,
} from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function V3SubNav({
  active,
  breadcrumbs,
}: {
  active?: "doctors" | "hospitals" | "departments" | "diagnostics" | "consult" | "emergency";
  breadcrumbs?: BreadcrumbItem[];
}) {
  const navItems = [
    { key: "doctors", label: "Doctors", href: "/v3/doctors", icon: Stethoscope },
    { key: "hospitals", label: "Hospitals", href: "/v3/hospitals", icon: Building2 },
    { key: "departments", label: "Departments", href: "/v3/departments", icon: LayoutGrid },
    { key: "diagnostics", label: "Diagnostics", href: "/v3/diagnostics", icon: FlaskConical },
    { key: "consult", label: "Online Consultation", href: "/v3/online-consultation", icon: Video },
    { key: "emergency", label: "Emergency", href: "/v3/emergency", icon: Ambulance, isEmergency: true },
  ] as const;

  return (
    <div className="bg-[#092B4C] text-white border-b border-sky-900/60 mt-20 md:mt-24">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.key;
            const isEmergency = "isEmergency" in item && item.isEmergency;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm sm:text-[14.5px] font-bold whitespace-nowrap transition ${
                  isEmergency
                    ? "bg-rose-50 text-[#DC3545] hover:bg-rose-100"
                    : isActive
                    ? "bg-[#0878D1] text-white shadow-xs"
                    : "text-slate-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </div>

        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="hidden lg:flex items-center gap-1.5 text-xs text-slate-300">
            <Link href="/v3" className="inline-flex items-center gap-1 hover:text-white transition">
              <Home className="w-3.5 h-3.5" /> Home
            </Link>
            {breadcrumbs.map((b, i) => (
              <React.Fragment key={i}>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                {b.href ? (
                  <Link href={b.href} className="hover:text-white transition">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-white font-semibold truncate max-w-[200px]">{b.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}

export function V3MobileBottomNav({
  active = "home",
}: {
  active?: "home" | "doctors" | "hospitals" | "departments" | "portal";
}) {
  const items = [
    { key: "home", label: "Home", href: "/v3", icon: Home },
    { key: "doctors", label: "Doctors", href: "/v3/doctors", icon: Stethoscope },
    { key: "hospitals", label: "Hospitals", href: "/v3/hospitals", icon: Building2 },
    { key: "departments", label: "Depts", href: "/v3/departments", icon: LayoutGrid },
    { key: "portal", label: "Portal", href: "/portal", icon: User },
  ] as const;

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-[#DCE7F0] shadow-lg grid grid-cols-5 py-2 px-1 text-center">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.key;
        return (
          <Link
            key={item.key}
            href={item.href}
            className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
              isActive ? "text-[#0878D1]" : "text-slate-600"
            }`}
          >
            <Icon className="w-4 h-4" />
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
