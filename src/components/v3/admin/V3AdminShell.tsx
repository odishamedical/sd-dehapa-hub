"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  BLUEPRINT_MODULES,
  V3_ADMIN_ROLES,
  V3AdminRole,
} from "@/lib/v3AdminRoles";
import { districtsByState } from "@/lib/locations";
import V3ProviderDirectoryModule from "@/components/v3/admin/V3ProviderDirectoryModule";
import V3ImportsModule from "@/components/v3/admin/V3ImportsModule";
import V3ClaimsVerificationModule from "@/components/v3/admin/V3ClaimsVerificationModule";
import V3WebsiteContentModule from "@/components/v3/admin/V3WebsiteContentModule";
import V3EmergencyModule from "@/components/v3/admin/V3EmergencyModule";
import V3AdsModule from "@/components/v3/admin/V3AdsModule";
import V3HospitalOpsModule from "@/components/v3/admin/V3HospitalOpsModule";
import V3RevenueModule from "@/components/v3/admin/V3RevenueModule";
import V3CareOpsModule from "@/components/v3/admin/V3CareOpsModule";
import V3InquiriesModule from "@/components/v3/admin/V3InquiriesModule";
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  Database,
  FileText,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from "lucide-react";

interface AdminMe {
  uid: string;
  email: string;
  role: V3AdminRole;
  assignedDistricts: string[];
  projectId: string;
}

interface OverviewPayload {
  projectId: string;
  role: V3AdminRole;
  kpis: {
    totalProviders: number;
    verifiedProviders: number;
    legacyVerifiedProviders?: number;
    unclaimedProviders: number;
    pendingClaims: number;
    pendingImports: number;
    emergencyCount: number;
  };
  districtCoverage: { district: string; total: number; verified: number }[];
  priorityQueue: {
    id: string;
    title: string;
    count: number;
    severity: string;
    targetModule: string;
    note: string;
  }[];
  recentAudit: {
    id: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId: string;
    reason: string;
    createdAt: string | null;
  }[];
}

interface AdminUserRow {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  assignedDistricts: string[];
  updatedBy: string;
  updatedAt: string | null;
}

export default function V3AdminShell() {
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminMe, setAdminMe] = useState<AdminMe | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  // Shell UI state
  const [activeModule, setActiveModule] = useState<string>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [districtFilter, setDistrictFilter] = useState<string>("ALL");
  const [showNotifs, setShowNotifs] = useState(false);

  // Data state
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
  const [auditEvents, setAuditEvents] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Role assignment form (Super Admin only)
  const [targetEmail, setTargetEmail] = useState("");
  const [targetRole, setTargetRole] = useState<V3AdminRole | "revoke">("platform_admin");
  const [targetDistricts, setTargetDistricts] = useState<string[]>(["Sambalpur"]);
  const [roleReason, setRoleReason] = useState("");
  const [savingRole, setSavingRole] = useState(false);

  const authedFetch = useCallback(async (url: string, init?: RequestInit) => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not signed in.");
    const token = await user.getIdToken();
    const res = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init?.headers || {}),
      },
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || `Request failed (${res.status})`);
    }
    return json;
  }, []);

  const loadModuleData = useCallback(
    async (mod: string, dist: string, me: AdminMe) => {
      setDataLoading(true);
      try {
        if (mod === "overview") {
          const data = await authedFetch(
            `/api/v3/admin/overview?district=${encodeURIComponent(dist)}`
          );
          setOverview(data);
        } else if (mod === "users-roles" && ["super_admin", "platform_admin"].includes(me.role)) {
          const data = await authedFetch("/api/v3/admin/roles");
          setAdminUsers(data.users || []);
        } else if (mod === "audit" && ["super_admin", "platform_admin"].includes(me.role)) {
          const data = await authedFetch("/api/v3/admin/audit");
          setAuditEvents(data.events || []);
        }
      } catch (err: any) {
        setActionMsg(err.message || "Failed to load data.");
      } finally {
        setDataLoading(false);
      }
    },
    [authedFetch]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthError(null);
      if (!user) {
        setAdminMe(null);
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      try {
        const token = await user.getIdToken(true);
        const res = await fetch("/api/v3/admin/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (!res.ok) {
          setAdminMe(null);
          setAuthError(json.error || "Access Denied: Not an authorized DEHAPA V3 Admin.");
        } else {
          setAdminMe(json);
        }
      } catch (err: any) {
        setAdminMe(null);
        setAuthError(err.message || "Failed to verify admin token.");
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (adminMe) {
      loadModuleData(activeModule, districtFilter, adminMe);
    }
  }, [adminMe, activeModule, districtFilter, loadModuleData]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: any) {
      setAuthError(err.message || "Email sign-in failed.");
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err: any) {
      setAuthError(err.message || "Google sign-in failed.");
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeedSynthetic = async () => {
    if (!adminMe) return;
    setActionMsg(null);
    try {
      const res = await authedFetch("/api/v3/admin/overview", { method: "POST" });
      setActionMsg(`Seeded ${res.seeded} synthetic staging records and logged audit event.`);
      await loadModuleData("overview", districtFilter, adminMe);
    } catch (err: any) {
      setActionMsg(err.message);
    }
  };

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminMe) return;
    setSavingRole(true);
    setActionMsg(null);
    try {
      const res = await authedFetch("/api/v3/admin/roles", {
        method: "POST",
        body: JSON.stringify({
          email: targetEmail,
          role: targetRole,
          assignedDistricts: targetRole === "district_manager" ? targetDistricts : [],
          reason: roleReason,
        }),
      });
      setActionMsg(`Updated ${res.email || targetEmail} → ${res.role}. Audit event recorded.`);
      setTargetEmail("");
      setRoleReason("");
      await loadModuleData("users-roles", districtFilter, adminMe);
    } catch (err: any) {
      setActionMsg(err.message);
    } finally {
      setSavingRole(false);
    }
  };

  // Loading Screen
  if (authLoading) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[#F3F8FC] flex items-center justify-center">
        <div className="bg-white border border-[#D6E7F3] rounded-2xl p-8 shadow-sm text-center space-y-3">
          <div className="w-8 h-8 border-4 border-[#0878D1] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-bold text-[#092B4C]">Verifying DEHAPA V3 Admin Session...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated or Unauthorized (401/403) Gate
  if (!fbUser || !adminMe) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[#F3F8FC] flex items-center justify-center p-4 overflow-y-auto">
        <div className="w-full max-w-md bg-white border border-[#D6E7F3] rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-[#092B4C] text-white p-6 space-y-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-[#7CE8DF] text-[11px] font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              Staging • sd-dehapa-v3-staging
            </div>
            <h1 className="text-xl font-black text-white">DEHAPA V3 Super Admin</h1>
            <p className="text-xs text-slate-300">
              Server-enforced Firebase Authentication &amp; Role-Based Access Control.
            </p>
          </div>

          <div className="p-6 space-y-5">
            {authError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-xs text-rose-800 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-extrabold">Authorization Denied</strong>
                  <span>{authError}</span>
                </div>
              </div>
            )}

            {fbUser && !adminMe ? (
              <div className="space-y-4 text-center">
                <p className="text-sm text-slate-700">
                  Signed in as <strong className="text-[#092B4C]">{fbUser.email}</strong>, which does not hold an admin role.
                </p>
                <button
                  type="button"
                  onClick={() => signOut(auth)}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#092B4C] hover:bg-[#0878D1] text-white text-sm font-bold py-2.5 px-4 rounded-xl transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Sign Out &amp; Switch Account
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleGoogleSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#0878D1] hover:bg-[#0665B2] text-white text-sm font-bold py-2.5 px-4 rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50"
                >
                  <Globe className="w-4 h-4" /> Sign in with Google
                </button>

                <div className="relative text-center text-xs text-slate-400">
                  <span className="bg-white px-2 relative z-10 font-semibold">OR EMAIL &amp; PASSWORD</span>
                  <div className="border-t border-slate-200 absolute inset-x-0 top-1/2" />
                </div>

                <form onSubmit={handleEmailSignIn} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-[#092B4C] mb-1">Admin Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@dehapa.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E7F3] text-sm text-[#092B4C] focus:outline-none focus:ring-2 focus:ring-[#0878D1]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#092B4C] mb-1">Password</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E7F3] text-sm text-[#092B4C] focus:outline-none focus:ring-2 focus:ring-[#0878D1]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full bg-[#092B4C] hover:bg-[#0878D1] text-white text-sm font-bold py-2.5 px-4 rounded-xl transition cursor-pointer disabled:opacity-50"
                  >
                    {signingIn ? "Signing In..." : "Sign In Securely"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const visibleModules = BLUEPRINT_MODULES.filter((m) => m.allowedRoles.includes(adminMe.role));
  const activeNavItem = BLUEPRINT_MODULES.find((m) => m.id === activeModule);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#092B4C] text-white">
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="DehaPa" className="w-9 h-9 rounded-lg bg-white p-1 object-contain" />
          <div>
            <div className="text-sm font-black tracking-tight text-white">DEHAPA V3</div>
            <div className="text-[11px] font-bold text-[#7CE8DF]">Super Admin</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {visibleModules.map((mod) => {
          const active = activeModule === mod.id;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => {
                setActiveModule(mod.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-bold transition cursor-pointer ${
                active
                  ? "bg-[#0878D1] text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="text-[10px] font-black text-[#7CE8DF] w-5 shrink-0">{mod.number}</span>
                <span className="truncate">{mod.label}</span>
              </span>
              {!mod.implementedInBatchA && (
                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-white/10 text-slate-300 shrink-0">
                  Batch {mod.batch}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2.5">
        <div className="bg-white/5 rounded-xl p-3 space-y-1">
          <div className="text-xs font-bold text-white truncate">{adminMe.email}</div>
          <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-[#7CE8DF]">
            <ShieldCheck className="w-3 h-3" /> {adminMe.role.replace("_", " ")}
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut(auth)}
          className="w-full inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-rose-600 text-white text-xs font-bold py-2 px-3 rounded-xl transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[9999] bg-[#F3F8FC] text-[#092B4C] flex overflow-hidden">
      {/* Desktop Navy Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-full">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Command Header */}
        <header className="bg-white border-b border-[#D6E7F3] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl border border-[#D6E7F3] text-[#092B4C]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-[#092B4C]">
                  {activeNavItem?.number} {activeNavItem?.label}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-teal-50 border border-[#00A99D]/30 text-[#00A99D] text-[10px] font-extrabold uppercase">
                  {process.env.NEXT_PUBLIC_DEHAPA_ENV === "staging" ? "Staging" : "Production"}: {adminMe.projectId}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Global Geography Filter */}
            <div className="hidden sm:flex items-center gap-1.5 bg-[#F3F8FC] border border-[#D6E7F3] rounded-xl px-2.5 py-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#0878D1]" />
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                aria-label="Filter by district"
                className="bg-transparent text-xs font-bold text-[#092B4C] focus:outline-none"
              >
                <option value="ALL">All Odisha Districts</option>
                {(districtsByState["Odisha"] || []).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifs((v) => !v)}
                aria-label="Notifications"
                className="p-2 rounded-xl bg-[#F3F8FC] border border-[#D6E7F3] text-[#092B4C] hover:bg-[#E2EFFA] transition relative cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span className="w-2 h-2 rounded-full bg-[#00A99D] absolute top-1.5 right-1.5" />
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-[#D6E7F3] rounded-2xl shadow-xl p-4 z-40 space-y-2 text-xs">
                  <div className="font-black text-[#092B4C]">System Status</div>
                  <p className="text-slate-600">
                    Connected strictly to <strong>{adminMe.projectId}</strong> with server-verified RBAC.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => loadModuleData(activeModule, districtFilter, adminMe)}
              className="inline-flex items-center gap-1.5 bg-[#0878D1] hover:bg-[#0665B2] text-white text-xs font-bold px-3 py-2 rounded-xl transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {actionMsg && (
            <div className="bg-white border border-[#00A99D] rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold text-[#092B4C] flex items-center justify-between gap-3 shadow-xs">
              <span>{actionMsg}</span>
              <button type="button" onClick={() => setActionMsg(null)} className="text-slate-400 hover:text-[#092B4C]">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* MODULE 01: OVERVIEW */}
          {activeModule === "overview" && (
            <div className="space-y-6">
              {/* 4 KPI Tiles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  {
                    label: "Directory Providers",
                    value: overview?.kpis.totalProviders ?? 0,
                    sub: `Credential Verified: ${overview?.kpis.verifiedProviders ?? 0} • Legacy Verified: ${overview?.kpis.legacyVerifiedProviders ?? 0} (Requires Review) • ${overview?.kpis.unclaimedProviders ?? 0} Unclaimed`,
                    icon: Stethoscope,
                    accent: "text-[#0878D1] bg-[#E8F4FD]",
                  },
                  {
                    label: "Pending Claims",
                    value: overview?.kpis.pendingClaims ?? 0,
                    sub: "Awaiting ownership & credential review",
                    icon: ShieldCheck,
                    accent: "text-[#00A99D] bg-teal-50",
                  },
                  {
                    label: "Import Review Queue",
                    value: overview?.kpis.pendingImports ?? 0,
                    sub: "Staged external records",
                    icon: Database,
                    accent: "text-indigo-600 bg-indigo-50",
                  },
                  {
                    label: "Emergency Listings",
                    value: overview?.kpis.emergencyCount ?? 0,
                    sub: "Active emergency records",
                    icon: AlertTriangle,
                    accent: "text-rose-600 bg-rose-50",
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className="bg-white border border-[#D6E7F3] hover:border-[#0878D1]/50 rounded-2xl p-5 shadow-xs transition flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">{kpi.label}</div>
                        <div className="text-2xl sm:text-3xl font-black text-[#092B4C] mt-1">{kpi.value}</div>
                        <div className="text-xs font-medium text-slate-600 mt-1.5">{kpi.sub}</div>
                      </div>
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${kpi.accent}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Priority Action Queue */}
                <section className="lg:col-span-7 bg-white border border-[#D6E7F3] rounded-2xl p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-[#0878D1]" /> Priority Action Queue
                    </h2>
                    {adminMe.role === "super_admin" && process.env.NEXT_PUBLIC_DEHAPA_ENV === "staging" && (
                      <button
                        type="button"
                        onClick={handleSeedSynthetic}
                        className="inline-flex items-center gap-1.5 bg-[#0878D1] hover:bg-[#0665B2] text-white text-xs font-bold px-3 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Seed Synthetic Data
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {(overview?.priorityQueue || []).map((q) => (
                      <div
                        key={q.id}
                        className="p-3.5 rounded-xl bg-[#F3F8FC] border border-[#D6E7F3] flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#092B4C]">{q.title}</div>
                          <div className="text-xs text-slate-600">{q.note}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveModule(q.targetModule)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#D6E7F3] text-xs font-extrabold text-[#0878D1] hover:bg-[#E8F4FD] shrink-0 transition cursor-pointer"
                        >
                          <span>{q.count}</span>
                          <span>{q.count === 1 ? "Item" : "Items"}</span>
                          <span>&rarr;</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Geographic Coverage */}
                <section className="lg:col-span-5 bg-white border border-[#D6E7F3] rounded-2xl p-5 shadow-xs space-y-4">
                  <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#00A99D]" /> Geographic Coverage
                  </h2>
                  {(overview?.districtCoverage || []).length === 0 ? (
                    <p className="text-xs text-slate-600 bg-[#F3F8FC] rounded-xl p-4">
                      No directory providers found across districts yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {(overview?.districtCoverage || []).map((row) => (
                        <div key={row.district} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold">
                            <span className="text-[#092B4C]">{row.district}</span>
                            <span className="text-[#00A99D]">
                              {row.verified}/{row.total} Verified
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#F3F8FC] overflow-hidden">
                            <div
                              className="h-full bg-[#00A99D] rounded-full"
                              style={{ width: `${Math.max(12, Math.round((row.verified / Math.max(1, row.total)) * 100))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Recent Administrative Activity */}
              <section className="bg-white border border-[#D6E7F3] rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#0878D1]" /> Recent Administrative Activity
                  </h2>
                  {["super_admin", "platform_admin"].includes(adminMe.role) && (
                    <button
                      type="button"
                      onClick={() => setActiveModule("audit")}
                      className="text-xs font-bold text-[#0878D1] hover:underline cursor-pointer"
                    >
                      View Full Audit Log &rarr;
                    </button>
                  )}
                </div>
                {(overview?.recentAudit || []).length === 0 ? (
                  <p className="text-xs text-slate-600">No audit events recorded yet.</p>
                ) : (
                  <div className="divide-y divide-[#EBF3FA] text-xs">
                    {(overview?.recentAudit || []).map((ev) => (
                      <div key={ev.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-extrabold text-[#092B4C]">{ev.action}</span>{" "}
                          <span className="text-slate-600">by {ev.actorEmail}</span>
                          {ev.reason && <span className="text-slate-500"> — {ev.reason}</span>}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400">
                          {ev.createdAt ? new Date(ev.createdAt).toLocaleString() : "Pending"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* MODULE 02: IDENTITY & ACCESS (USERS & ROLES) */}
          {activeModule === "users-roles" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Role Assignment Form (Super Admin Only) */}
              <section className="lg:col-span-5 bg-white border border-[#D6E7F3] rounded-2xl p-5 shadow-xs space-y-4">
                <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0878D1]" /> Assign / Update Admin Role
                </h2>
                {adminMe.role !== "super_admin" ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
                    Only <strong>Super Admin</strong> can grant or revoke admin roles.
                  </div>
                ) : (
                  <form onSubmit={handleAssignRole} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-[#092B4C] mb-1">
                        User Email (must exist in Firebase Auth)
                      </label>
                      <input
                        type="email"
                        required
                        value={targetEmail}
                        onChange={(e) => setTargetEmail(e.target.value)}
                        placeholder="staff@dehapa.com"
                        className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#092B4C] mb-1">Role</label>
                      <select
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm bg-white"
                      >
                        {V3_ADMIN_ROLES.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label} — {r.scope}
                          </option>
                        ))}
                        <option value="revoke">Revoke Admin Access</option>
                      </select>
                    </div>
                    {targetRole === "district_manager" && (
                      <div>
                        <label className="block text-xs font-bold text-[#092B4C] mb-1">
                          Assigned Districts (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={targetDistricts.join(", ")}
                          onChange={(e) =>
                            setTargetDistricts(
                              e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                            )
                          }
                          placeholder="Sambalpur, Bargarh"
                          className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-bold text-[#092B4C] mb-1">
                        Audit Reason (Required)
                      </label>
                      <input
                        type="text"
                        required
                        value={roleReason}
                        onChange={(e) => setRoleReason(e.target.value)}
                        placeholder="e.g. Onboarding Sambalpur verification officer"
                        className="w-full px-3 py-2 rounded-xl border border-[#D6E7F3] text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingRole}
                      className="w-full bg-[#0878D1] hover:bg-[#0665B2] text-white text-sm font-bold py-2.5 px-4 rounded-xl transition cursor-pointer disabled:opacity-50"
                    >
                      {savingRole ? "Updating Claims..." : "Save Role & Log Audit"}
                    </button>
                  </form>
                )}
              </section>

              {/* Admin Users Table */}
              <section className="lg:col-span-7 bg-white border border-[#D6E7F3] rounded-2xl p-5 shadow-xs space-y-4">
                <h2 className="text-base font-black text-[#092B4C]">Authorized Admins</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F3F8FC] text-[#092B4C] border-b border-[#D6E7F3]">
                        <th className="py-2.5 px-3 font-extrabold">User</th>
                        <th className="py-2.5 px-3 font-extrabold">Role</th>
                        <th className="py-2.5 px-3 font-extrabold">Districts</th>
                        <th className="py-2.5 px-3 font-extrabold">Updated By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBF3FA]">
                      {adminUsers.map((u) => (
                        <tr key={u.uid}>
                          <td className="py-2.5 px-3 font-bold text-[#092B4C]">{u.email}</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded-full bg-[#E8F4FD] text-[#0878D1] font-extrabold uppercase text-[10px]">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {u.assignedDistricts.length > 0 ? u.assignedDistricts.join(", ") : "All"}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500">{u.updatedBy || "—"}</td>
                        </tr>
                      ))}
                      {adminUsers.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-slate-500">
                            No records in `admin_users` yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* MODULE 12: AUDIT & SETTINGS */}
          {activeModule === "audit" && (
            <section className="bg-white border border-[#D6E7F3] rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-[#092B4C] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#0878D1]" /> Immutable Administrative Audit Log
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A99D]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Append-Only Enforced
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F3F8FC] text-[#092B4C] border-b border-[#D6E7F3]">
                      <th className="py-2.5 px-3 font-extrabold">Action</th>
                      <th className="py-2.5 px-3 font-extrabold">Actor</th>
                      <th className="py-2.5 px-3 font-extrabold">Target</th>
                      <th className="py-2.5 px-3 font-extrabold">Reason</th>
                      <th className="py-2.5 px-3 font-extrabold">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF3FA]">
                    {auditEvents.map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-2.5 px-3 font-extrabold text-[#092B4C]">{ev.action}</td>
                        <td className="py-2.5 px-3 text-slate-700">
                          {ev.actorEmail} <span className="text-slate-400">({ev.actorRole})</span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {ev.targetType}/{ev.targetId}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{ev.reason || "—"}</td>
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                          {ev.createdAt ? new Date(ev.createdAt).toLocaleString() : "Pending"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* MODULE 03: PROVIDER DIRECTORY (BATCH B) */}
          {activeModule === "providers" && (
            <V3ProviderDirectoryModule
              role={adminMe.role}
              assignedDistricts={adminMe.assignedDistricts}
              globalDistrict={districtFilter}
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* MODULE 04: IMPORTS & ENRICHMENT (BATCH C) */}
          {activeModule === "imports" && (
            <V3ImportsModule
              role={adminMe.role}
              assignedDistricts={adminMe.assignedDistricts}
              globalDistrict={districtFilter}
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* MODULE 05: CLAIMS & CREDENTIAL VERIFICATION (BATCH C) */}
          {activeModule === "claims" && (
            <V3ClaimsVerificationModule
              role={adminMe.role}
              globalDistrict={districtFilter}
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* MODULE 06: HOSPITAL & PROVIDER OPERATIONS (BATCH E) */}
          {activeModule === "hospitals" && (
            <V3HospitalOpsModule
              role={adminMe.role}
              globalDistrict={districtFilter}
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* MODULE 07: WEBSITE CONTROL & HEALTH LIBRARY (BATCH D) */}
          {activeModule === "content" && (
            <V3WebsiteContentModule
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* MODULE 08: EMERGENCY DIRECTORY (BATCH D) */}
          {activeModule === "emergency" && (
            <V3EmergencyModule
              role={adminMe.role}
              assignedDistricts={adminMe.assignedDistricts}
              globalDistrict={districtFilter}
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* MODULE 09: ADS & PROMOTIONS (BATCH D) */}
          {activeModule === "ads" && (
            <V3AdsModule
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* MODULE 10: REVENUE & FINANCIAL ADMINISTRATION (BATCH F) */}
          {activeModule === "revenue" && (
            <V3RevenueModule
              role={adminMe.role}
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* MODULE 11: INQUIRIES & OUTREACH */}
          {activeModule === "inquiries" && (
            <V3InquiriesModule
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* MODULE 12: HEALTHCARE SERVICES & PATIENT OPERATIONS (BATCH G) */}
          {activeModule === "care-ops" && (
            <V3CareOpsModule
              role={adminMe.role}
              authedFetch={authedFetch}
              onToast={setActionMsg}
            />
          )}

          {/* FUTURE BATCH MODULES PLACEHOLDER */}
          {!["overview", "users-roles", "providers", "imports", "claims", "hospitals", "content", "emergency", "ads", "revenue", "inquiries", "care-ops", "audit"].includes(activeModule) && (
            <section className="bg-white border border-[#D6E7F3] rounded-2xl p-8 shadow-xs max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F4FD] text-[#0878D1] text-xs font-extrabold">
                <Lock className="w-3.5 h-3.5" />
                Planned for Batch {activeNavItem?.batch}
              </div>
              <h2 className="text-xl font-black text-[#092B4C]">
                Module {activeNavItem?.number}: {activeNavItem?.label}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                This module is reserved in the DEHAPA V3 Master Blueprint navigation shell and will be implemented in{" "}
                <strong>Batch {activeNavItem?.batch}</strong> after Batch A security review.
              </p>
              <button
                type="button"
                onClick={() => setActiveModule("overview")}
                className="inline-flex items-center gap-2 bg-[#0878D1] text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" /> Back to Overview
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
