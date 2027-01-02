"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "dehapa_pwa_dismissed_until";
const DISMISS_DAYS = 14;

export default function InstallAppBanner() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosMode, setIosMode] = useState<"safari" | "chrome" | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Register minimal Service Worker for Android PWA installability
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Hide if already installed in standalone/app mode
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    // Respect user dismissal cooldown
    try {
      const until = Number(localStorage.getItem(DISMISS_KEY) || "0");
      if (until > Date.now()) return;
    } catch {}

    // Detect iPhone / iPad (Safari vs Chrome on iOS)
    const ua = window.navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    if (isIOS) {
      const isCriOS = /CriOS/i.test(ua);
      setIosMode(isCriOS ? "chrome" : "safari");
      setVisible(true);
      return;
    }

    // Listen for Android / Chromium install prompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", () => {
      setVisible(false);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 86400000));
    } catch {}
  };

  const handleAndroidInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  if (pathname?.startsWith("/v3/admin")) return null;
  if (!visible || (!deferredPrompt && !iosMode)) return null;

  return (
    <div
      role="dialog"
      aria-label="Install DehaPa App"
      className="fixed bottom-[74px] md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-50 bg-[#092B4C] text-white border border-sky-400/30 rounded-2xl p-3.5 shadow-2xl flex items-center gap-3"
    >
      <img
        src="/icons/icon-192.png"
        alt="DehaPa"
        className="w-11 h-11 rounded-xl bg-white p-1 shrink-0 object-contain"
      />

      <div className="min-w-0 flex-1">
        <div className="text-sm font-black text-white leading-tight">Install DehaPa App</div>
        {iosMode ? (
          <p className="text-xs text-slate-200 mt-0.5 leading-snug">
            Tap <Share className="w-3.5 h-3.5 inline -mt-0.5 text-[#7CE8DF]" />{" "}
            <strong className="text-white">Share</strong>{" "}
            {iosMode === "chrome" ? "(top-right)" : "(bottom)"} &rarr;{" "}
            <strong className="text-white">Add to Home Screen</strong>
          </p>
        ) : (
          <p className="text-xs text-slate-200 mt-0.5 leading-snug">
            Quick 1-tap access to doctors, hospitals &amp; free health guides.
          </p>
        )}
      </div>

      {deferredPrompt && (
        <button
          type="button"
          onClick={handleAndroidInstall}
          className="inline-flex items-center gap-1.5 bg-[#00A99D] hover:bg-[#009488] text-white text-xs font-extrabold px-3 py-2 rounded-xl shrink-0 shadow-sm transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Install
        </button>
      )}

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Close install prompt"
        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 shrink-0 transition cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
