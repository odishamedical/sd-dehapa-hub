"use client";

import { useState } from "react";

export default function InjectDoctorsPage() {
  const [status] = useState(
    "Disabled: Unauthenticated client-side /inject is disabled for security. Use /v3/admin Provider Directory or Imports."
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="bg-white p-8 rounded-2xl shadow-xl text-center max-w-md w-full">
        <h1 className="text-2xl font-black text-slate-800 mb-4">Database Injection</h1>
        <div className="p-4 rounded-xl font-bold bg-amber-50 text-amber-800">
          {status}
        </div>
      </div>
    </div>
  );
}
