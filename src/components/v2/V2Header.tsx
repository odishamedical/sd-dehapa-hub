"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Bell, ChevronDown, LogOut, Settings, Calendar, FileText, LayoutDashboard, Menu, X } from "lucide-react";
import Image from "next/image";
import { auth, db } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";

interface NotifItem {
  id: string;
  patientName?: string;
  providerName?: string;
  inquiryType?: string;
  message?: string;
}

export default function V2Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false); 
  const [userName, setUserName] = useState<string | null>(null);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState<NotifItem[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      const email = localStorage.getItem("sd_current_user_email");
      const name = localStorage.getItem("sd_current_user_name");
      const avatar = localStorage.getItem("sd_current_user_avatar");
      const role = localStorage.getItem("sd_current_user_role");
      if (email) {
        setIsLoggedIn(true);
        // Default to email prefix if name is not set
        setUserName(name && name !== "null" ? name : email.split('@')[0]);
        setUserAvatar(avatar && avatar !== "null" ? avatar : null);
        setUserRole(role);
      } else {
        setIsLoggedIn(false);
        setUserAvatar(null);
        setUserRole(null);
      }
    };
    
    checkAuth();
    window.addEventListener("sd_auth_change", checkAuth);
    return () => window.removeEventListener("sd_auth_change", checkAuth);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleNotifs = async () => {
    const next = !showNotifs;
    setShowNotifs(next);
    setShowUserMenu(false);
    if (next && notifs.length === 0) {
      try {
        const q = query(collection(db, "dehapa_inquiries"), orderBy("createdAt", "desc"), limit(5));
        const snap = await getDocs(q);
        setNotifs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotifItem, "id">) })));
      } catch {
        // ignore if unauthenticated
      }
    }
  };

  return (
    <header 
      className={`fixed top-0 w-full z-50 transition-all duration-300 h-20 md:h-24 flex items-center justify-between px-4 md:px-8 bg-white/95 backdrop-blur-md border-b border-slate-200 ${
        isScrolled ? 'shadow-md' : 'shadow-sm'
      }`}
    >
      {/* Logo */}
      <Link href="/" className="flex items-center gap-3 group">
        <div className="relative w-12 h-12 md:w-16 md:h-16 flex items-center justify-center transition-transform group-hover:scale-105 shrink-0">
          <Image src="/logo.png" alt="DehaPa Logo" fill sizes="64px" className="object-contain relative z-10" priority />
        </div>
        <div className="flex flex-col justify-center">
          <span className="font-black text-3xl md:text-4xl tracking-tight text-[#0a2540] leading-none">
            DehaPa
          </span>
          <span className="text-[10px] md:text-xs font-bold text-blue-600 uppercase tracking-widest leading-tight mt-1">
            Your Health, Our Mission
          </span>
        </div>
      </Link>

      {/* Main Navigation */}
      <nav className="hidden lg:flex gap-3 items-center h-full">
        <Link href="/" className="text-sm font-bold text-blue-700 hover:text-blue-800 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 px-4 py-2 rounded-full transition-all shadow-sm">
          Home
        </Link>
        
        {/* Find Care Dropdown */}
        <div className="relative group flex items-center">
          <button className="text-sm font-bold text-slate-700 group-hover:text-blue-700 bg-white/40 hover:bg-white/60 border border-white/60 px-4 py-2 rounded-full transition-all shadow-sm flex items-center gap-1">
            Find Care <ChevronDown className="w-4 h-4 transition-transform group-hover:rotate-180" />
          </button>
          <div className="absolute top-12 left-0 w-56 bg-white/95 backdrop-blur-xl border border-white/80 shadow-2xl rounded-2xl py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top group-hover:translate-y-0 translate-y-2">
            <Link href="/v3/doctors" className="block px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600">Doctors</Link>
            <Link href="/v3/hospitals" className="block px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600">Hospitals</Link>
            <Link href="/v3/diagnostics" className="block px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600">Labs &amp; Diagnostics</Link>
            <Link href="/search/pharmacies" className="block px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600">Pharmacies</Link>
          </div>
        </div>

        {/* Telehealth Dropdown */}
        <div className="relative group flex items-center">
          <button className="text-sm font-bold text-slate-700 group-hover:text-indigo-700 bg-white/40 hover:bg-white/60 border border-white/60 px-4 py-2 rounded-full transition-all shadow-sm flex items-center gap-1">
            Telehealth <ChevronDown className="w-4 h-4 transition-transform group-hover:rotate-180" />
          </button>
          <div className="absolute top-12 left-0 w-60 bg-white/95 backdrop-blur-xl border border-white/80 shadow-2xl rounded-2xl py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top group-hover:translate-y-0 translate-y-2">
            <Link href="/v3/online-consultation" className="block px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600">Online Consultation (Phase 2)</Link>
            <Link href="/v3/doctors" className="block px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600">Find In-Person OPD</Link>
          </div>
        </div>

        <Link href="/v3/providers" className="text-sm font-bold text-slate-700 hover:text-teal-700 bg-white/40 hover:bg-white/60 border border-white/60 px-4 py-2 rounded-full transition-all shadow-sm">
          For Providers
        </Link>
      </nav>

      {/* Auth & Actions */}
      <div className="flex items-center gap-4">

        {!isLoggedIn ? (
          <div className="flex items-center gap-2 lg:gap-3">
            <Link href="/login" className="text-xs lg:text-sm font-bold text-slate-700 hover:text-blue-600 transition-colors px-2 lg:px-4 py-2">
              Login
            </Link>
            <Link href="/login" className="bg-blue-600 hover:bg-blue-700 text-white text-xs lg:text-sm font-bold py-2 lg:py-2.5 px-3 lg:px-6 rounded-xl shadow-[0_4px_15px_rgba(37,99,235,0.3)] transition-all hover:-translate-y-0.5">
              Sign Up
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={toggleNotifs}
                aria-label="Notifications"
                className="relative p-2.5 text-slate-700 hover:text-[#0f766e] transition-colors bg-slate-100 hover:bg-teal-50 rounded-full border border-slate-200 cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
              </button>

              {showNotifs && (
                <div className="absolute top-full right-0 mt-3 w-80 bg-white border border-slate-200 shadow-2xl rounded-2xl py-2 z-50 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-[#0a2540]">Notifications</span>
                    <Link
                      href={userRole === "doctor" ? "/portal/doctor/express" : "/portal/admin/inquiries"}
                      onClick={() => setShowNotifs(false)}
                      className="text-xs font-bold text-[#0f766e] hover:underline"
                    >
                      Open Inbox &rarr;
                    </Link>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {notifs.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 text-center">
                        No recent alerts. Check your portal inbox for updates.
                      </div>
                    ) : (
                      notifs.map((n) => (
                        <Link
                          key={n.id}
                          href={userRole === "doctor" ? "/portal/doctor/express" : "/portal/admin/inquiries"}
                          onClick={() => setShowNotifs(false)}
                          className="block px-4 py-3 hover:bg-slate-50 transition"
                        >
                          <div className="text-xs font-bold text-[#0a2540] truncate">
                            {n.patientName || "Patient"} &rarr; {n.providerName || "DehaPa Desk"}
                          </div>
                          <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{n.message || n.inquiryType}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            
            {/* User Avatar Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1 pr-3 bg-white/60 backdrop-blur-md border border-white/80 rounded-full shadow-sm hover:shadow-md transition-all group"
              >
                {userAvatar ? (
                  <img src={userAvatar} alt={userName || "User"} className="w-9 h-9 rounded-full object-cover shadow-inner border border-white/60" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-inner uppercase">
                    {userName ? userName.substring(0, 2) : "U"}
                  </div>
                )}
                <span className="hidden sm:block text-sm font-bold text-slate-700 group-hover:text-blue-600 max-w-[100px] truncate">{userName || "User"}</span>
                <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-blue-600 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute top-full right-0 mt-3 w-64 bg-white/95 backdrop-blur-xl border border-white/80 shadow-2xl rounded-2xl py-2 z-50 overflow-hidden transform origin-top-right transition-all">
                  
                  {/* User Info Header */}
                  <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50">
                    <p className="text-sm font-bold text-slate-800">{userName}</p>
                    <p className="text-xs text-slate-500 font-medium truncate">My Account</p>
                  </div>
                  
                  {/* Menu Links */}
                  <div className="py-2">
                    {(userRole === 'super_admin' || userRole === 'admin') && (
                      <Link href="/portal/admin" className="flex items-center gap-3 px-5 py-2.5 text-sm font-bold text-teal-700 hover:bg-teal-50 transition-colors border-b border-slate-100">
                        <svg className="w-4 h-4 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg> Admin Panel
                      </Link>
                    )}
                    <Link href="/portal" className="flex items-center gap-3 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                      <LayoutDashboard className="w-4 h-4 text-slate-400" /> My Dashboard
                    </Link>
                    <Link href="/portal#appointments" className="flex items-center gap-3 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                      <Calendar className="w-4 h-4 text-slate-400" /> My Appointments
                    </Link>
                    <Link href="/portal#medical_vault" className="flex items-center gap-3 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                      <FileText className="w-4 h-4 text-slate-400" /> Medical Records
                    </Link>
                    <Link href="/portal#settings" className="flex items-center gap-3 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                      <Settings className="w-4 h-4 text-slate-400" /> Settings
                    </Link>
                  </div>
                  
                  {/* Logout Footer */}
                  <div className="border-t border-slate-100 py-2">
                    <button 
                      onClick={async () => {
                        try {
                          await signOut(auth);
                        } catch (e) {
                          console.error("Firebase logout failed", e);
                        }
                        localStorage.removeItem("sd_current_user_email");
                        localStorage.removeItem("sd_current_user_name");
                        localStorage.removeItem("sd_current_user_uid");
                        localStorage.removeItem("sd_current_user_role");
                        localStorage.removeItem("sd_current_user_avatar");
                        localStorage.removeItem("sd_current_user_profile_complete");
                        window.dispatchEvent(new Event("sd_auth_change"));
                        setIsLoggedIn(false);
                        window.location.href = "/";
                      }}
                      className="w-full flex items-center gap-3 px-5 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Hamburger Menu Toggle */}
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="lg:hidden p-2 text-slate-700 hover:text-blue-600 transition-colors bg-white/40 backdrop-blur-md rounded-xl border border-white/60 shadow-sm"
        >
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-full left-0 w-full bg-white/95 backdrop-blur-2xl border-b border-white/80 shadow-2xl flex flex-col py-4 px-6 z-50 transition-all">
          <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="py-3 text-lg font-bold text-slate-800 border-b border-slate-100 flex items-center gap-2">
            Home
          </Link>
          
          <div className="py-3 border-b border-slate-100 flex flex-col gap-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Find Care</span>
            <Link href="/v3/doctors" onClick={() => setIsMobileMenuOpen(false)} className="pl-4 py-2 text-base font-bold text-slate-700 hover:text-blue-600">Doctors</Link>
            <Link href="/v3/hospitals" onClick={() => setIsMobileMenuOpen(false)} className="pl-4 py-2 text-base font-bold text-slate-700 hover:text-blue-600">Hospitals</Link>
            <Link href="/v3/diagnostics" onClick={() => setIsMobileMenuOpen(false)} className="pl-4 py-2 text-base font-bold text-slate-700 hover:text-blue-600">Labs &amp; Diagnostics</Link>
            <Link href="/search/pharmacies" onClick={() => setIsMobileMenuOpen(false)} className="pl-4 py-2 text-base font-bold text-slate-700 hover:text-blue-600">Pharmacies</Link>
          </div>

          <div className="py-3 border-b border-slate-100 flex flex-col gap-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Telehealth</span>
            <Link href="/v3/online-consultation" onClick={() => setIsMobileMenuOpen(false)} className="pl-4 py-2 text-base font-bold text-slate-700 hover:text-indigo-600">Online Consultation (Phase 2)</Link>
            <Link href="/v3/doctors" onClick={() => setIsMobileMenuOpen(false)} className="pl-4 py-2 text-base font-bold text-slate-700 hover:text-indigo-600">Find In-Person OPD</Link>
          </div>

          <Link href="/v3/providers" onClick={() => setIsMobileMenuOpen(false)} className="py-3 text-lg font-bold text-slate-800 flex items-center gap-2 mt-2">
            For Providers
          </Link>
        </div>
      )}
    </header>
  );
}
