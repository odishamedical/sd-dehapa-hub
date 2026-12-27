export interface InstitutionProfile {
  slug: string;
  shortName: string;
  fullName: string;
  location: string;
  established: string;
  affiliation: string;
  bedCapacity: string;
  mbbsSeats: string;
  pgSeats: string;
  officialWebsite: string;
  tagline: string;
  historySummary: string;
  infrastructureHighlights: string[];
  clinicalServices: string[];
  departments: string[];
  googleFormUrl?: string;
  badgeText?: string;
  heroImage?: string;
  leadership?: {
    role: string;
    name: string;
    creds: string;
    photo: string;
    message: string;
  }[];
  facilities?: {
    tag: string;
    title: string;
    summary: string;
    image: string;
  }[];
}

export const INSTITUTIONS: Record<string, InstitutionProfile> = {
  vimsar: {
    slug: "vimsar",
    shortName: "VIMSAR, Burla",
    fullName: "Veer Surendra Sai Institute of Medical Sciences and Research (VIMSAR)",
    location: "Burla, Sambalpur, Odisha – 768017",
    established: "July 1959",
    affiliation: "Odisha University of Health Sciences (OUHS)",
    bedCapacity: "1,400+ Beds",
    mbbsSeats: "200–250 MBBS / Year",
    pgSeats: "120+ MD/MS Seats",
    officialWebsite: "https://www.vimsar.ac.in",
    badgeText: "Est. July 1959 • 1,400+ Beds • OUHS Affiliated",
    heroImage: "/vimsar/vimsar_hero_building.jpg",
    leadership: [
      {
        role: "Dean & Principal",
        name: "Prof. (Dr.) Pradeep Kumar Mohanty",
        creds: "MBBS, MD (General Medicine) • VIMSAR, Burla",
        photo: "/vimsar/faculty_hd/dr_pradeep_kumar_mohanty.jpg",
        message:
          "VIMSAR Burla stands as Western Odisha's beacon of medical education and tertiary patient care—shaping compassionate clinicians and serving millions across Odisha, Chhattisgarh, and Jharkhand.",
      },
      {
        role: "Director",
        name: "Prof. (Dr.) Lal Mohan Nayak",
        creds: "MBBS, MD (Obs & Gynaecology) • VIMSAR, Burla",
        photo: "/vimsar/faculty_hd/dr_lal_mohan_nayak.jpg",
        message:
          "Our mission is to unite clinical excellence, super-specialty research, and accessible healthcare so every patient arriving at Burla receives dignified, timely treatment.",
      },
      {
        role: "Medical Superintendent",
        name: "Prof. (Dr.) Dulal Kishun Soren",
        creds: "MS, Hospital Administration • VIMSAR, Burla",
        photo: "/vimsar/faculty_hd/dr_dulal_kishun_soren.jpg",
        message:
          "With 1,400+ indoor beds, 24×7 trauma care, and dedicated super-specialty ICUs, our hospital team works round the clock to deliver reliable public healthcare.",
      },
    ],
    facilities: [
      {
        tag: "CENTRAL OPD",
        title: "24+ Clinical & Super-Specialty OPDs",
        summary:
          "Daily outpatient consultations across General Medicine, Surgery, Obs & Gynae, Paediatrics, Cardiology, Neurology, and Orthopaedics.",
        image: "/vimsar/unit_opd.jpg",
      },
      {
        tag: "DIAGNOSTICS",
        title: "Regional Diagnostic & Central Lab",
        summary:
          "24×7 automated pathology, digital imaging, CT/MRI diagnostics, and central laboratory services supporting inpatient and OPD care.",
        image: "/vimsar/unit_rdc_diagnostic.jpg",
      },
      {
        tag: "24×7 BLOOD CENTRE",
        title: "Transfusion & Component Bank",
        summary:
          "Round-the-clock blood component separation, emergency cross-matching, and donor services for trauma, surgical, and maternity care.",
        image: "/vimsar/unit_blood_bank.jpg",
      },
      {
        tag: "TERTIARY CARE",
        title: "Sickle Cell Institute & Trauma ICU",
        summary:
          "Specialized Western Odisha Sickle Cell Care, ART Centre, Modular OTs, and 1,400+ bed multi-specialty ICU & emergency services.",
        image: "/vimsar/unit_sickle_cell.jpg",
      },
    ],
    tagline:
      "Western Odisha's premier tertiary referral medical institute & teaching hospital—uniting present faculty, illustrious alumni, PG residents, and MBBS scholars.",
    historySummary:
      "Established in July 1959 as Burla Medical College (Odisha's second medical college) under Chief Minister Harekrushna Mahatab, later named VSS Medical College after freedom fighter Veer Surendra Sai, and upgraded to VIMSAR. Today it serves as a vital tertiary referral centre for Western Odisha as well as adjoining regions of Chhattisgarh and Jharkhand.",
    infrastructureHighlights: [
      "1,400+ bed multi-specialty teaching hospital with dedicated Super-Specialty Block & ICUs",
      "Modern Operation Theatres, ESWL unit, digital imaging, and Central Laboratory",
      "1,500-seat Kalam Auditorium, Central Medical Library, and Medical Education Unit (METU)",
      "Separate UG, PG, and Nursing Hostels with sports grounds and multi-gymnasiums",
    ],
    clinicalServices: [
      "24×7 Trauma & Emergency Medicine",
      "Super-Specialty Cardiology, Neurology, Neurosurgery, Urology & Plastic Surgery",
      "Sickle Cell Clinic, ART Centre & Blood Centre",
      "General Medicine, Surgery, Obs & Gynaecology, Paediatrics & Orthopaedics",
    ],
    departments: [
      "Anatomy",
      "Physiology",
      "Biochemistry",
      "Pathology",
      "Pharmacology",
      "Microbiology",
      "Forensic Medicine & Toxicology",
      "Community Medicine",
      "General Medicine",
      "General Surgery",
      "Obstetrics & Gynaecology",
      "Paediatrics",
      "Orthopaedics",
      "Ophthalmology",
      "ENT",
      "Anaesthesiology",
      "Dermatology",
      "Psychiatry",
      "Pulmonary Medicine",
      "Radiodiagnosis",
      "Cardiology",
      "Neurology",
      "Neurosurgery",
      "Urology",
    ],
  },
  "kishori-global": {
    slug: "kishori-global",
    shortName: "Kishori Global, Bargarh",
    fullName: "Kishori Global Hospital & Kishori IVF (Est. 1994)",
    location: "Bhatli Chowk, Milan Vihar, Dang, Bargarh, Odisha – 768028",
    established: "March 1994 (IVF 2013)",
    affiliation: "NABH-Certified Multispeciality Hospital & IVF Centre",
    bedCapacity: "24×7 ICU, SNCU & Modular OT",
    mbbsSeats: "28+ Specialists",
    pgSeats: "4.5 / 5 ★ (671+ Reviews)",
    officialWebsite: "https://dehapa.com/kishori-global",
    tagline:
      "Trusted multispeciality, fertility (Kishori IVF), maternity, and 24×7 emergency care serving Bargarh, Sambalpur, and Western Odisha.",
    historySummary:
      "Founded in March 1994 by Chairman Dr. Pyarilal Tripathy and expanded with Kishori IVF in 2013, Kishori Global Hospital delivers metro-grade multispeciality care at economical prices for families across Western Odisha.",
    infrastructureHighlights: [
      "24×7 Emergency, Trauma Care & Multiparameter ICU with Ventilator Support",
      "Modular Operation Theatres for Laparoscopy, Joint Replacement, Urology & Neurosurgery",
      "Kishori IVF & ICSI Fertility Lab + Special Newborn Care Unit (SNCU)",
      "MRI, CT Scan, Digital X-Ray, 24×7 Blood Bank, Dialysis & Automated Pathology",
    ],
    clinicalServices: [
      "Obstetrics, Gynaecology & Kishori IVF",
      "General Medicine, Diabetology & Critical Care",
      "Visiting Super-Specialists: Cardiac Surgery, Neurosurgery, Urology & Surgical Oncology",
      "Preventive Health Checkups (Basic ₹499, Premium ₹1,999, Senior Citizen ₹1,999)",
    ],
    departments: [
      "Obstetrics, Gynaecology & IVF",
      "General Medicine & Diabetology",
      "Paediatrics & SNCU",
      "General Surgery & Trauma",
      "Cardiac Surgery",
      "Neurosurgery",
      "Urology",
      "Surgical Oncology",
      "ENT, Eye, Skin & Dental",
    ],
  },
};
