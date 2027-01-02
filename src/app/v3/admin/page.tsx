import React from "react";
import type { Metadata } from "next";
import V3AdminShell from "@/components/v3/admin/V3AdminShell";

export const metadata: Metadata = {
  title:
    process.env.NEXT_PUBLIC_DEHAPA_ENV === "staging"
      ? "DEHAPA V3 Super Admin (Staging)"
      : "DEHAPA V3 Super Admin",
  robots: { index: false, follow: false },
};

export default function V3AdminPage() {
  return <V3AdminShell />;
}
