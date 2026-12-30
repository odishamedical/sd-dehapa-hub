import seedDoctors from "@/data/seed_doctors.json";

export interface V3Department {
  slug: string;
  name: string;
  image: string;
  heroImage?: string;
  tagline: string;
  about: string;
  services: string[];
  match: string[];
}

export interface V3HospitalLeader {
  role: string;
  name: string;
  creds: string;
  photo?: string;
  doctorId?: string;
}

export interface V3Hospital {
  slug: string;
  name: string;
  shortName: string;
  type: "Govt. Medical College & Hospital" | "NABH Multispeciality" | "Corporate Hospital" | "Regional Hub";
  city: string;
  district: string;
  state: string;
  address: string;
  image: string;
  beds: string;
  deptCountLabel: string;
  doctorCountLabel: string;
  about: string;
  highlights: string[];
  leadership?: V3HospitalLeader[];
  departments?: string[];
  legacyUrl?: string;
}

export const V3_DEPARTMENTS: V3Department[] = [
  {
    slug: "general-medicine",
    name: "General Medicine",
    image: "/vimsar/depts/dept_general_medicine.jpg",
    tagline: "Comprehensive Adult & Internal Medicine Care",
    about: "Diagnosis, treatment, and long-term management of diabetes, hypertension, infectious fevers, respiratory illnesses, and multi-organ medical conditions.",
    services: ["Diabetes & Metabolic Care", "Hypertension Management", "Fever & Infectious Diseases", "Respiratory & COPD Care", "Preventive Health Checkups"],
    match: ["general medicine", "medicine", "internal medicine"],
  },
  {
    slug: "general-surgery",
    name: "General Surgery",
    image: "/vimsar/depts/dept_general_surgery.jpg",
    tagline: "Laparoscopic, Trauma & Surgical Care",
    about: "Comprehensive surgical care covering abdominal, hernia, gallbladder, thyroid, trauma, and minimally invasive laparoscopic procedures.",
    services: ["Laparoscopic Surgery", "Hernia & Gallbladder Care", "Trauma & Emergency Surgery", "Thyroid & Breast Surgery", "GI Surgical Procedures"],
    match: ["general surgery", "surgery"],
  },
  {
    slug: "cardiology",
    name: "Cardiology",
    image: "/vimsar/depts/dept_cardiology.jpg",
    heroImage: "/v3/dept-cardiology-hero.jpg",
    tagline: "Heart & Vascular Care",
    about: "Diagnosis, treatment, and prevention of coronary artery disease, heart failure, arrhythmias, hypertension, and structural heart conditions.",
    services: ["Heart Disease Management", "ECG & Echocardiography", "Angioplasty & Stenting Evaluation", "Heart Failure & BP Care", "Preventive Cardiology"],
    match: ["cardiology", "cardiac"],
  },
  {
    slug: "orthopaedics",
    name: "Orthopaedics",
    image: "/vimsar/depts/dept_orthopaedics.jpg",
    tagline: "Bone, Joint, Spine & Trauma Care",
    about: "Specialized treatment for fractures, joint replacement, arthritis, sports injuries, and spine disorders.",
    services: ["Fracture & Trauma Care", "Joint Replacement", "Arthritis & Pain Management", "Spine Care", "Sports Injury Rehab"],
    match: ["orthopaedics", "orthopedics", "ortho"],
  },
  {
    slug: "paediatrics",
    name: "Paediatrics",
    image: "/vimsar/depts/dept_paediatrics.jpg",
    tagline: "Newborn, Child & Adolescent Healthcare",
    about: "Dedicated care for infants, children, and adolescents including immunizations, growth monitoring, NICU care, and paediatric infections.",
    services: ["Newborn & NICU Care", "Childhood Immunization", "Growth & Nutrition", "Paediatric Infections", "Adolescent Health"],
    match: ["paediatrics", "pediatrics"],
  },
  {
    slug: "neurology",
    name: "Neurology",
    image: "/vimsar/depts/dept_neurology.jpg",
    tagline: "Brain, Nerve & Stroke Care",
    about: "Expert medical management of stroke, epilepsy, migraine, neuropathy, movement disorders, and neurodegenerative conditions.",
    services: ["Stroke & Neuro-Emergency", "Epilepsy & Seizure Clinic", "Migraine & Headache Care", "Neuropathy & Nerve Care", "Movement Disorders"],
    match: ["neurology"],
  },
  {
    slug: "obstetrics-gynaecology",
    name: "Obstetrics & Gynaecology",
    image: "/vimsar/depts/dept_obs_gynae.jpg",
    tagline: "Maternity, High-Risk Pregnancy & Women's Health",
    about: "Complete women's healthcare spanning antenatal checkups, high-risk obstetrics, painless delivery, PCOS, and gynaecologic surgery.",
    services: ["Antenatal & Maternity Care", "High-Risk Pregnancy", "PCOS & Menstrual Health", "Gynaecological Laparoscopy", "Menopause Care"],
    match: ["obstetrics", "gynaecology", "gynecology", "o&g"],
  },
  {
    slug: "ophthalmology",
    name: "Ophthalmology",
    image: "/vimsar/depts/dept_ophthalmology.jpg",
    tagline: "Vision, Cataract, Retina & Eye Care",
    about: "Comprehensive eye care including cataract surgery, glaucoma screening, diabetic retinopathy management, and paediatric ophthalmology.",
    services: ["Cataract Evaluation", "Glaucoma Screening", "Retina & Diabetic Eye Care", "Refraction & Vision", "Cornea Care"],
    match: ["ophthalmology", "eye"],
  },
  {
    slug: "nephrology",
    name: "Nephrology",
    image: "/v3/depts/dept_nephrology.jpg",
    tagline: "Kidney Care, Dialysis & Transplant Support",
    about: "Specialized management of chronic kidney disease (CKD), acute kidney injury, dialysis, hypertension, and electrolyte disorders.",
    services: ["CKD Management", "Hemodialysis & Peritoneal Dialysis", "Kidney Stone Prevention", "Diabetic Nephropathy", "Transplant Follow-up"],
    match: ["nephrology"],
  },
  {
    slug: "plastic-surgery",
    name: "Plastic & Reconstructive Surgery",
    image: "/v3/depts/dept_plastic_surgery.jpg",
    tagline: "Reconstructive, Burn & Microvascular Care",
    about: "Reconstructive surgery for burns, trauma defects, cleft lip/palate, hand injuries, and aesthetic restoration.",
    services: ["Burn Care & Reconstruction", "Post-Trauma Reconstruction", "Cleft Lip & Palate", "Hand & Microsurgery", "Scar Revision"],
    match: ["plastic", "reconstructive"],
  },
  {
    slug: "gastroenterology",
    name: "Gastroenterology",
    image: "/v3/depts/dept_gastroenterology.jpg",
    tagline: "Digestive, Liver & Endoscopy Care",
    about: "Comprehensive diagnosis and care for acidity, ulcers, fatty liver, hepatitis, pancreatitis, IBD, and GI endoscopy.",
    services: ["Liver & Hepatitis Clinic", "Endoscopy & Colonoscopy", "Acid Reflux & Ulcer Care", "Pancreatic Disorders", "IBD Management"],
    match: ["gastroenterology", "gastro"],
  },
  {
    slug: "endocrinology",
    name: "Endocrinology & Diabetes",
    image: "/v3/depts/dept_endocrinology.jpg",
    tagline: "Diabetes, Thyroid & Hormonal Care",
    about: "Targeted care for Type 1 & Type 2 diabetes, thyroid disorders, PCOS hormones, osteoporosis, and metabolic health.",
    services: ["Diabetes Management", "Thyroid Clinic", "Hormonal & Pituitary Care", "Osteoporosis & Bone Health", "Obesity & Metabolism"],
    match: ["endocrinology", "diabetes"],
  },
  {
    slug: "oncology",
    name: "Oncology & Cancer Care",
    image: "/v3/depts/dept_oncology.jpg",
    tagline: "Medical, Surgical & Preventive Oncology",
    about: "Multidisciplinary cancer screening, early diagnosis, chemotherapy support, surgical oncology, and palliative care.",
    services: ["Cancer Screening", "Chemotherapy Support", "Surgical Oncology", "Palliative & Pain Care", "Follow-up Surveillance"],
    match: ["oncology", "cancer"],
  },
  {
    slug: "emergency-icu",
    name: "Emergency & Critical Care / ICU",
    image: "/v3/depts/dept_emergency_icu.jpg",
    tagline: "24×7 Trauma, Resuscitation & Intensive Care",
    about: "Round-the-clock emergency triage, ventilator support, cardiac resuscitation, poisoning, and polytrauma stabilization.",
    services: ["24×7 Casualty & Triage", "Ventilator & ICU Support", "Polytrauma Stabilization", "Cardiac Emergency", "Toxicology & Snakebite Care"],
    match: ["emergency", "critical care", "icu"],
  },
  {
    slug: "ivf-fertility",
    name: "IVF & Fertility Care",
    image: "/v3/depts/dept_ivf_fertility.jpg",
    tagline: "Assisted Reproduction & Couple Fertility Counseling",
    about: "Evidence-based fertility evaluation, ovulation induction, IUI, IVF/ICSI support, and compassionate reproductive care.",
    services: ["Fertility Workup", "IUI & IVF Counseling", "PCOS & Ovulation Care", "Male Infertility Care", "Pre-Conception Guidance"],
    match: ["ivf", "fertility", "reproductive"],
  },
  {
    slug: "ent",
    name: "ENT (Ear, Nose & Throat)",
    image: "/vimsar/depts/dept_ent.jpg",
    tagline: "Ear, Sinus, Voice & Head-Neck Care",
    about: "Medical and surgical treatment for hearing loss, sinusitis, tonsillitis, vertigo, and head-neck disorders.",
    services: ["Ear & Hearing Care", "Sinus & Allergy Clinic", "Tonsil & Throat Surgery", "Vertigo Evaluation", "Voice Disorders"],
    match: ["ent", "otorhinolaryngology"],
  },
  {
    slug: "dermatology",
    name: "Dermatology",
    image: "/vimsar/depts/dept_dermatology.jpg",
    tagline: "Skin, Hair & Nail Care",
    about: "Clinical care for eczema, psoriasis, fungal infections, acne, hair disorders, and dermatologic procedures.",
    services: ["Clinical Dermatology", "Allergy & Eczema Care", "Hair & Scalp Clinic", "Infectious Skin Care", "Leprosy & STI Clinic"],
    match: ["dermatology", "skin"],
  },
  {
    slug: "psychiatry",
    name: "Psychiatry & Mental Health",
    image: "/vimsar/depts/dept_psychiatry.jpg",
    tagline: "Mental Wellness, De-addiction & Counseling",
    about: "Confidential, compassionate care for depression, anxiety, sleep disorders, child behavioral health, and de-addiction.",
    services: ["Depression & Anxiety Care", "Sleep Disorder Clinic", "De-addiction Support", "Child & Adolescent Psychiatry", "Family Counseling"],
    match: ["psychiatry", "mental health"],
  },
  {
    slug: "pulmonary-medicine",
    name: "Pulmonology (Chest Medicine)",
    image: "/vimsar/depts/dept_pulmonary_medicine.jpg",
    tagline: "Asthma, COPD, TB & Lung Care",
    about: "Diagnosis and care for asthma, COPD, tuberculosis, sleep apnea, and interstitial lung diseases.",
    services: ["Asthma & Allergy Clinic", "COPD & Spirometry", "TB & Chest Infections", "Sleep Apnea Care", "Pleural Procedures"],
    match: ["pulmonary", "pulmonology", "chest", "tb"],
  },
  {
    slug: "neurosurgery",
    name: "Neurosurgery",
    image: "/vimsar/depts/dept_neurosurgery.jpg",
    tagline: "Brain, Spine & Head-Injury Surgery",
    about: "Surgical care for head trauma, brain tumors, spinal disc prolapse, hydrocephalus, and neurovascular emergencies.",
    services: ["Head Injury Trauma", "Brain Tumor Surgery", "Spine & Disc Surgery", "Hydrocephalus Care", "Neuro-ICU Support"],
    match: ["neurosurgery"],
  },
  {
    slug: "urology",
    name: "Urology",
    image: "/vimsar/depts/dept_urology.jpg",
    tagline: "Kidney Stone, Prostate & Urinary Care",
    about: "Endoscopic and surgical care for kidney stones, prostate enlargement, urinary tract reconstruction, and uro-oncology.",
    services: ["Kidney Stone Laser/Endoscopy", "Prostate Care", "Urinary Tract Surgery", "Andrology", "Paediatric Urology"],
    match: ["urology"],
  },
  {
    slug: "anaesthesiology",
    name: "Anaesthesiology",
    image: "/vimsar/depts/dept_anaesthesiology.jpg",
    tagline: "Perioperative Care, Pain Clinic & Critical Care",
    about: "Safe surgical anaesthesia, pre-anaesthetic checkups, postoperative pain management, and ICU ventilator support.",
    services: ["Pre-Anaesthetic Checkup", "Surgical Anaesthesia", "Pain Clinic", "ICU Support", "Labour Analgesia"],
    match: ["anaesthesiology", "anesthesiology", "anaesthesia"],
  },
  {
    slug: "radiodiagnosis",
    name: "Radiodiagnosis & Imaging",
    image: "/vimsar/depts/dept_radiodiagnosis.jpg",
    tagline: "MRI, CT Scan, Ultrasound & X-Ray",
    about: "High-precision diagnostic imaging including MRI, multi-slice CT, Doppler ultrasound, and digital radiography.",
    services: ["MRI & CT Imaging", "Doppler & Ultrasound", "Digital X-Ray", "Interventional Radiology", "Mammography"],
    match: ["radiodiagnosis", "radiology", "imaging"],
  },
  {
    slug: "dentistry",
    name: "Dentistry & Oral Surgery",
    image: "/vimsar/depts/dept_dentistry.jpg",
    tagline: "Dental, Root Canal & Maxillofacial Care",
    about: "Preventive and restorative dental care, painless extractions, root canal treatment, and maxillofacial trauma surgery.",
    services: ["Root Canal & Restorative", "Oral & Maxillofacial Surgery", "Scaling & Gum Care", "Paediatric Dentistry", "Jaw Trauma Care"],
    match: ["dentistry", "dental"],
  },
  {
    slug: "pathology",
    name: "Pathology & Lab Medicine",
    image: "/vimsar/depts/dept_pathology.jpg",
    tagline: "Histopathology, Hematology & Cytology",
    about: "Accurate biopsy analysis, hematology, FNAC, and clinical pathology supporting evidence-based diagnosis.",
    services: ["Hematology & Blood Panels", "Histopathology & Biopsy", "FNAC & Cytology", "Bone Marrow Studies", "Frozen Section"],
    match: ["pathology"],
  },
  {
    slug: "microbiology",
    name: "Microbiology",
    image: "/vimsar/depts/dept_microbiology.jpg",
    tagline: "Culture, Sensitivity & Infection Control",
    about: "Bacterial, viral, and fungal diagnostics guiding targeted antibiotic therapy and hospital infection control.",
    services: ["Blood & Urine Culture", "Antibiotic Sensitivity", "Viral Serology", "Mycology", "Infection Control"],
    match: ["microbiology"],
  },
  {
    slug: "biochemistry",
    name: "Biochemistry",
    image: "/vimsar/depts/dept_biochemistry.jpg",
    tagline: "Clinical Chemistry, Hormones & Metabolic Panels",
    about: "Automated liver, kidney, lipid, cardiac marker, and hormone assays for rapid clinical decisions.",
    services: ["LFT & KFT Panels", "Lipid & Diabetic Profiles", "Thyroid & Hormone Assays", "Cardiac Biomarkers", "Electrolytes"],
    match: ["biochemistry"],
  },
  {
    slug: "community-medicine",
    name: "Community Medicine",
    image: "/vimsar/depts/dept_community_medicine.jpg",
    tagline: "Public Health, Immunization & Preventive Outreach",
    about: "Preventive healthcare, maternal-child outreach, epidemiology, and vaccination programs across Western Odisha.",
    services: ["Immunization Clinics", "Epidemiology & Screening", "Maternal & Child Outreach", "Health Education", "Rural Health Camps"],
    match: ["community medicine", "psm"],
  },
  {
    slug: "transfusion-medicine",
    name: "Transfusion Medicine (Blood Bank)",
    image: "/vimsar/depts/dept_transfusion_medicine.jpg",
    tagline: "Safe Blood Banking & Component Therapy",
    about: "24×7 blood grouping, cross-matching, packed RBCs, platelets, FFP, and voluntary blood donation camps.",
    services: ["24×7 Blood Bank", "Platelet & Component Therapy", "Cross-Matching", "Donor Screening", "Apheresis"],
    match: ["transfusion", "blood bank"],
  },
  {
    slug: "anatomy",
    name: "Anatomy",
    image: "/vimsar/depts/dept_anatomy.jpg",
    tagline: "Medical Education & Clinical Anatomy",
    about: "Foundational human anatomy, embryology, and clinical teaching at medical college institutions.",
    services: ["Gross Anatomy", "Histology", "Embryology", "Medical Teaching", "Anatomical Research"],
    match: ["anatomy"],
  },
  {
    slug: "physiology",
    name: "Physiology",
    image: "/vimsar/depts/dept_physiology.jpg",
    tagline: "Clinical Physiology & Autonomic Testing",
    about: "Undergraduate and postgraduate medical teaching along with pulmonary function and neurophysiology labs.",
    services: ["Neurophysiology", "Pulmonary Function Lab", "Clinical Teaching", "Research"],
    match: ["physiology"],
  },
  {
    slug: "pharmacology",
    name: "Pharmacology",
    image: "/vimsar/depts/dept_pharmacology.jpg",
    tagline: "Rational Therapeutics & Pharmacovigilance",
    about: "Drug safety monitoring, adverse drug reaction (ADR) reporting, and clinical pharmacology education.",
    services: ["Pharmacovigilance (ADR)", "Rational Drug Use", "Clinical Trials Support", "Medical Teaching"],
    match: ["pharmacology"],
  },
  {
    slug: "forensic-medicine",
    name: "Forensic Medicine & Toxicology",
    image: "/vimsar/depts/dept_fmt.jpg",
    tagline: "Medico-Legal & Toxicology Services",
    about: "Medico-legal examinations, clinical toxicology support, and forensic medicine teaching.",
    services: ["Clinical Toxicology", "Medico-Legal Opinion", "Medical Ethics", "Teaching & Research"],
    match: ["forensic", "fmt"],
  },
];

export const V3_HOSPITALS: V3Hospital[] = [
  {
    slug: "vimsar",
    name: "VIMSAR, Burla",
    shortName: "VIMSAR, Burla",
    type: "Govt. Medical College & Hospital",
    city: "Burla",
    district: "Sambalpur",
    state: "Odisha",
    address: "Veer Surendra Sai Institute of Medical Sciences and Research, Burla, Sambalpur, Odisha – 768017",
    image: "/vimsar/vimsar_hero_building.jpg",
    beds: "1,400+ Beds",
    deptCountLabel: "27+ Depts",
    doctorCountLabel: "195+ Doctors",
    about: "Western Odisha's premier Government Medical College & Tertiary Referral Hospital serving Sambalpur, Bargarh, Jharsuguda, Sundargarh, Bolangir, and neighboring districts.",
    highlights: ["Tertiary Care", "Trauma & Emergency", "Teaching Hospital", "GJAY / Ayushman"],
    leadership: [
      {
        role: "Dean & Principal",
        name: "Prof. (Dr.) Pradeep Kumar Mohanty",
        creds: "MBBS, MD (General Medicine) • VIMSAR, Burla",
        photo: "/vimsar/faculty_hd/dr_pradeep_kumar_mohanty.jpg",
        doctorId: "dr-pradip-kumar-mohanty-dean-principal-vimsar",
      },
      {
        role: "Director",
        name: "Prof. (Dr.) Lal Mohan Nayak",
        creds: "MBBS, MD (Obs & Gynaecology) • VIMSAR, Burla",
        photo: "/vimsar/faculty_hd/dr_lal_mohan_nayak.jpg",
      },
      {
        role: "Medical Superintendent",
        name: "Prof. (Dr.) Dulal Kishun Soren",
        creds: "MS, Hospital Administration • VIMSAR, Burla",
        photo: "/vimsar/faculty_hd/dr_dulal_kishun_soren.jpg",
      },
    ],
    legacyUrl: "/vimsar",
  },
  {
    slug: "kishori-global",
    name: "Kishori Global Hospital",
    shortName: "Kishori Global Hospital",
    type: "NABH Multispeciality",
    city: "Bargarh",
    district: "Bargarh",
    state: "Odisha",
    address: "Bargarh, Odisha – 768028",
    image: "/kishori/New_Buliding_Kishori_Global_1200.jpg",
    beds: "100+ Beds",
    deptCountLabel: "12+ Depts",
    doctorCountLabel: "28+ Doctors",
    about: "Leading NABH-standard multispeciality hospital in Bargarh offering 24×7 ICU, Obstetrics & Gynaecology, IVF & Fertility, Orthopaedics, General Surgery, and Diagnostics.",
    highlights: ["24×7 ICU & Emergency", "IVF & Fertility", "Women & Child Care", "Advanced Surgery"],
    leadership: [
      {
        role: "Chairman",
        name: "Dr. Pyarilal Tripathy",
        creds: "Chief Fertility Expert • MBBS, MD (O&G), VIMSAR Burla",
        photo: "/kishori/Dr._Pyarilal_Tripathy_380.jpg",
      },
      {
        role: "Medical Director",
        name: "Dr. Nishant Debta",
        creds: "Medicine Specialist • MBBS, MD (Medicine), IDF Diabetes",
        photo: "/kishori/Dr._Nishant_Debta_380.jpg",
      },
      {
        role: "Managing Director",
        name: "Mr. Sai Sumiran Tripathy",
        creds: "Managing Director, Kishori Global Hospital",
        photo: "/kishori/Mr._Sai_Sumiran_Tripathy_380.jpg",
      },
    ],
    legacyUrl: "/kishori-global",
  },
];

export function getDepartmentBySlug(slug: string): V3Department | undefined {
  return V3_DEPARTMENTS.find((d) => d.slug === slug);
}

export function getHospitalBySlug(slug: string): V3Hospital | undefined {
  return V3_HOSPITALS.find((h) => h.slug === slug);
}

export function getDoctorsForDepartment(deptSlug: string) {
  const dept = getDepartmentBySlug(deptSlug);
  if (!dept) return [];
  return (seedDoctors as any[]).filter((d) => {
    const sub = `${d.subCategory || ""} ${d.department || ""} ${d.qualification || ""}`.toLowerCase();
    return dept.match.some((m) => sub.includes(m));
  });
}

export function getDoctorsForHospital(hospitalSlug: string) {
  return (seedDoctors as any[]).filter((d) => {
    const slugs: string[] = Array.isArray(d.hospitalSlugs) ? d.hospitalSlugs : [];
    const affs: any[] = Array.isArray(d.affiliations) ? d.affiliations : [];
    return slugs.includes(hospitalSlug) || affs.some((a) => a.entitySlug === hospitalSlug);
  });
}
