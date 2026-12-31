import type { Metadata } from "next";
import "./globals.css";
import V2Header from "@/components/v2/V2Header";
import V2Breadcrumbs from "@/components/v2/V2Breadcrumbs";
import TenantProvider from "@/components/TenantContext";
import { initializePlugins } from "@/plugins";
import { PluginEngineProvider } from "@/plugins/core/PluginEngineProvider";

// Boot up the Switchboard engine
if (typeof window !== 'undefined') {
  initializePlugins();
} else {
  // Ensure it also initializes in SSR
  initializePlugins();
}

export const metadata: Metadata = {
  title: "Dehapa | Your Health, Our Mission",
  description: "India's most trusted healthcare network. Instantly find and book verified top-rated doctors, premium hospitals, pharmacies, and emergency services near you.",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    title: "DehaPa",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "Dehapa | Your Health, Our Mission",
    description: "India's most trusted healthcare network. Instantly find and book verified top-rated doctors, premium hospitals, pharmacies, and emergency services near you.",
    url: 'https://dehapa.com',
    type: 'website',
    images: [{
      url: '/og-home.png',
      width: 1280,
      height: 720,
      alt: 'DehaPa Health Network'
    }]
  }
};

import GlobalScannerController from "@/components/GlobalScannerController";
import GlobalTelemedicineFAB from "@/components/GlobalTelemedicineFAB";
import DoctorCommandDock from "@/components/DoctorCommandDock";
import UserPresenceProvider from "@/components/UserPresenceProvider";
import GlobalFooter from "@/components/GlobalFooter";
import InstallAppBanner from "@/components/InstallAppBanner";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          if (window.location.protocol === 'http:' && window.location.hostname !== 'localhost') {
            window.location.href = window.location.href.replace('http:', 'https:');
          }
        `}} />
      </head>
      <body className="min-h-full font-sans overflow-x-clip m-0 p-0">
        <TenantProvider>
          <PluginEngineProvider>
            <UserPresenceProvider />
            
            {/* Unified Clinical Light Root Wrapper */}
            <div className="v2-root min-h-screen bg-slate-50 flex flex-col relative overflow-x-hidden w-full">
              {/* Content Wrapper */}
              <div className="relative z-10 flex flex-col min-h-screen w-full">
                <V2Header />

                <main className="flex-1 flex flex-col pt-0 w-full">
                  <V2Breadcrumbs />
                  {children}
                </main>
              </div>
            </div>

            <GlobalFooter />
            <InstallAppBanner />
            <GlobalScannerController />
            <GlobalTelemedicineFAB />
            <DoctorCommandDock />
          </PluginEngineProvider>
        </TenantProvider>
      </body>
    </html>
  );
}
