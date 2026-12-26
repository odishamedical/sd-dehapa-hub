# DehaPa.com — Complete Master Project Report, Audit & Serial Execution Plan
**Project:** `sd-dehapa-hub` (`E:\web-app-projects-2026\sd-dehapa-hub`)  
**Ecosystem:** `DehaPa.com` (Web + Android App + Video Consult) × **Medical Directories** (VIMSAR, Kishori Global, SCB) × **15+ Medical Books** (SEO Library)  
**Created:** 2026-12-26 | **Rule:** Follow phases serially (`Phase 0 -> Phase 6`) and check off `[x]` as each item is verified to avoid rework or loops.

---

## 1. Complete Audit of Existing Features (`sd-dehapa-hub`)

### A. Public Discovery & Directory Pages (Already Built)
- **Home Page (`/`):** `src/app/page.tsx` — V2 Glass layout powered by Firestore `page_layouts/home` + `V2Hero`, `SquareTicket`, `WideTicket`, `PortraitTicket`.
- **Search Pages:** `/search/doctors`, `/search/hospitals`, `/search/labs`, `/search/pharmacies`, `/search/ambulances`
- **Unified Directory:** `/directory/[[...slug]]` (`ClientDirectory.tsx`, `directoryConfig.ts`)
- **Institutional Hubs:** `/vimsar`, `/institution/[slug]` (`InstitutionDirectoryView.tsx`)

### B. Entity Profile & Listing Views (Already Built)
- **Doctors:** `/doctor/[id]` (`DoctorListingView.tsx`, `DoctorProfileView.tsx`) — *Currently includes `PhoneRevealButton.tsx` (needs replacement with No-Phone Chat Box).*
- **Hospitals:** `/hospital/[id]` (`HospitalListingView.tsx`, `HospitalProfileView.tsx`, `HospitalProfileLayout.tsx`, `PremiumHospitalLayout.tsx`)
- **Chemists / Pharmacies:** `/pharmacy/[id]` (`PharmacyListingView.tsx`, `PharmacyProfileView.tsx`)
- **Diagnostic Labs:** `/lab/[id]` (`LabListingView.tsx`, `LabProfileView.tsx`)
- **Ambulances:** `/ambulance/[id]` (`AmbulanceLiveDispatch.tsx`, `AmbulanceTrackerMap.tsx`)
- **Shared Layout:** `UnifiedProfileLayout.tsx` (88 KB), `TicketCard.tsx`, `PremiumEntityTicket.tsx`

### C. Auth, Portals, Video & Payments (Already Built)
- **Auth & Claiming:** `/login`, `/claim`, `/invite/[code]`, WhatsApp OTP (`/api/whatsapp/auth/send`, `/verify`, `/session`)
- **Telemedicine & Video:** `/consultation/[id]` (`VideoRoom.tsx` with `@daily-co/daily-js` + `agora-rtc-sdk-ng`), `/api/video/create-room`, `GlobalTelemedicineFAB.tsx`
- **Payments:** `razorpay` (`/api/payments/create-order`, `/api/payments/verify`, `/portal/admin/payment-test`)
- **Provider Portals:** `/portal/doctor` (`DoctorOSDashboard.tsx`, `DoctorV2OwnerDashboard.tsx`), `/portal/hospital`, `/portal/lab`, `/portal/pharmacy`, `/portal/ambulance`, `/portal/vault`, `/doctor/prescription-pad`
- **Admin & Leads:** `/portal/admin` (`AdminDataCRM.tsx`, `AdminVerificationCRM.tsx`, `AdminWhatsAppDashboard.tsx`), Google Places crawler (`/api/crawler`, `/api/leads/search`, `/api/leads/outreach`)
- **Chat Service:** `src/services/chat.service.ts`

### D. Visual Assets Audit (`public/`)
- **`public/home/`:** Clean lightweight PNGs (`120–210 KB`) + `hero-home.png` (`5.1 MB`).
- **`public/v2/`, `public/images/cards/`, `public/stock/`:** Rich illustrations, **but 25+ PNGs are `5 MB – 9.5 MB` each**, causing slow mobile loading for village users on 3G/4G.

---

## 2. Strategic Changes Required (What We Keep, Change, & Add)

| Area | Current State | Target State (Village-Friendly + Busy-Doctor Ready) |
| :--- | :--- | :--- |
| **Doctor Privacy & Paid Consult** | `PhoneRevealButton` shows phone numbers | **Zero phone numbers / zero direct WhatsApp** in PDFs or web. **`● ONLINE NOW`** badge shows live doctors. **No free chat to doctors** — Doctor Chat & Video unlock **only after UPI/Razorpay fee payment**. **Free Inquiry** goes **only to DehaPa Helpdesk (Admin)**. |
| **Lead Routing** | Direct/unstructured | **Admin-First Concierge Mode (Default ON):** All patient messages go to Admin Inbox (+ WhatsApp alert to `+91 7683811120`) AND to Doctor Dashboard if claimed. Admin screens & routes cleanly. |
| **Home Page UX** | Technical glass layout | **Village-Friendly Home:** 1 Big Search Bar, Visual Symptom Icons (*Fever, Pregnancy & Baby, Heart, Bone/Joint, Brain/Stroke, Eye/Skin*), Featured Hubs (**VIMSAR**, **Kishori Global**), and 4 Service Tiles (*Doctors, Hospitals, Chemists, Labs*). |
| **Image Speed** | 5–9.5 MB raw PNGs | Compress all `public/` images to `< 150 KB` WebP (`< 1s` mobile load). |
| **Doctor Portal** | Complex 75 KB OS dashboard | Add **30-Second Busy Doctor Express View:** `Video ON/OFF` toggle + Pre-screened Patient Messages + 1-Click `Join Video` / `Reply`. |
| **Medical Books** | PDF/Print only | Add **`/guides/[book]/[chapter]`** SEO Library (300+ chapters) linking every chapter to its Author Doctor profile + ISBN Book purchase (`₹700/-`). |
| **Directory Sync** | Separate local JSONs | Seed **VIMSAR (195)** + **Kishori Global (28)** + **Book Authors** so every PDF link (`dehapa.com/doctor/<slug>`) opens a live profile. |
| **Multi-Hospital Linking** | Single hospital string per doctor | **One Master Doctor Profile** with `hospitalSlugs[]` + `affiliations[]` array. Querying `array-contains` shows the doctor on **all attached Hospitals & Diagnostic Centers** (with each place's specific OPD days), and the Doctor page lists all attached Hospitals/Labs. |
| **Monetization & AdSense** | AdEngine partial | Reserve clean, non-intrusive **Sponsor & Google AdSense slots** (`728×90` / `320×100` responsive banner + `300×250` partner/in-feed cards) across Home, Hospital, Diagnostic, Doctor & `/guides` SEO Book pages. |

---

## 3. Serial-Wise Development Checklist (Follow Strictly in Order)

### Phase 0: UI/UX Visual Mockups (Approve Design First — Zero Code Loops)
- [x] **0.1** Generate UI/UX mockup image: **Home Page (Desktop Web + Mobile Phone View)** — Village-friendly search, symptom icons, VIMSAR & Kishori hubs.
- [x] **0.2** Generate UI/UX mockup image: **Doctor Profile, Hospital Page & Diagnostic Center Page** (with multi-hospital linking & no phone numbers).
- [x] **0.3** Generate UI/UX mockup image: **Quick Patient Login / Register Screen** (Name + Mobile OTP, 15 seconds).
- [x] **0.4** Generate UI/UX mockup image: **Busy Doctor 30-Second Express Dashboard** (Availability toggle + Patient queue + Join Video).

### Phase 1: Cleanup & Speed Foundation
- [x] **1.1** Compress all oversized PNGs in `public/` (`250.6 MB → 14.0 MB`) + sync tight-cropped `logo.png` (`"Your Health, Our Mission"`).
- [x] **1.2** Archive unused `*_backup.tsx` files (`AdminDataCRM_backup.tsx`, `DashboardLayout_backup.tsx`) + lock `color-scheme: light` in `globals.css`.

### Phase 2: Village-Friendly Home, Search & Institutional Hubs
- [x] **2.1** Redesign `/` Home Page (`src/app/page.tsx` + `VillageHomeSections.tsx`) per approved Phase 0 mockup (Always-On Doctor + Free DehaPa strip, 6 Visual Symptom Cards, VIMSAR & Kishori Hubs, 4 ISBN Book Tickets, and Responsive AdSense slot).
- [x] **2.2** Build `/kishori-global` institutional hub (`src/app/kishori-global/page.tsx` + `src/data/kishori.json`) with 28 doctors, 3 leaders, 8 facility showcases, and Chairman's 2 ISBN Books.
- [ ] **2.3** Simplify `/search/doctors`, `/search/hospitals`, `/search/labs`, `/search/pharmacies` for 1-tap mobile filtering by City/District & Specialty.

### Phase 3: Privacy & Admin-First Chat Inquiry Engine
- [x] **3.1** Replace `PhoneRevealButton` (`src/components/PhoneRevealButton.tsx`) so zero doctor/provider phone numbers are ever exposed.
- [x] **3.2** Build **Quick Patient Register + Inquiry Chat Modal** (`src/components/AdminInquiryModal.tsx` — Name + Mobile → Message → `Free Helpdesk` vs. `Paid Video / Chat`).
- [x] **3.3** Build **Admin-First Inquiry Inbox** (`src/app/portal/admin/inquiries/page.tsx`) backed by Firestore `dehapa_inquiries`.

### Phase 4: Directory Data Sync (PDFs ↔ Website)
- [x] **4.1** Merge **VIMSAR (`195`)** + **Kishori Global (`28`)** into `src/data/seed_doctors.json` (`227` doctors with `hospitalSlugs[]` & `affiliations[]`) + create `scripts/sync_directory_to_firestore.mjs` (respects `verifiedByDoctor: true`).
- [x] **4.2** Wire `seed_doctors.json` into `/doctor/[id]` (`src/app/doctor/[id]/page.tsx`) so every PDF link resolves immediately with zero `"Mock"` fallbacks.

### Phase 5: Busy Doctor Express Dashboard & Video Conferencing
- [x] **5.1** Build `/portal/doctor/express` (`src/app/portal/doctor/express/page.tsx` — 1-tap `● ONLINE FOR VIDEO: ON/OFF` toggle, fee settings, pre-screened paid patient queue, `Join Video Call` & `Write Rx`, + `300×250` AdSense slot).
- [ ] **5.2** Live end-to-end test: **Patient Books Video → Razorpay UPI → Admin/Doctor Notified → `/consultation/[id]` Live Video Call**.

### Phase 6: Medical Books SEO Library & Android App
- [x] **6.1** Build `/guides`, `/guides/[book]`, and `/guides/[book]/[chapter]` (`71` chapters imported into `src/data/guides_catalog.json`) with `generateMetadata`, Author Doctor consult links, AdSense slot, and `MRP ₹700/-` book CTA.
- [x] **6.2** Prepare **Android App (PWA + TWA Foundation)**: `src/app/manifest.ts`, `public/icons/icon-192.png` & `icon-512.png`, and `scripts/build_android_twa.ps1` (run `build_android_twa.ps1` to generate APK/AAB).
