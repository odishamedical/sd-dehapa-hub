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
