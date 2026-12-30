export interface V3ConditionGuide {
  slug: string;
  letter: string;
  name: string;
  localName?: string;
  category: string;
  deptSlug: string;
  deptLabel: string;
  bookSlug?: string;
  bookTitle?: string;
  atAGlance: string;
  symptoms: string[];
  causes: string[];
  tests: { name: string; approxCostInr: string; purpose: string }[];
  treatmentAndCare: string[];
  redFlags: string[];
  faqs: { q: string; a: string }[];
}

export const V3_CONDITION_GUIDES: V3ConditionGuide[] = [
  {
    slug: "anemia",
    letter: "A",
    name: "Anemia (Low Hemoglobin)",
    localName: "Khoon Ki Kami / Raktahinata",
    category: "Blood & Nutrition",
    deptSlug: "general-medicine",
    deptLabel: "General Medicine Specialists",
    bookSlug: "pregnancy-and-motherhood",
    bookTitle: "Pregnancy and Motherhood",
    atAGlance:
      "Anemia happens when your blood lacks enough healthy red blood cells or hemoglobin to carry oxygen to your body's tissues. In India, iron deficiency, vitamin B12 deficiency, and pregnancy-related anemia are the most common—and very treatable—causes.",
    symptoms: [
      "Persistent tiredness, weakness, and low stamina during daily chores",
      "Pale skin, pale lower eyelids, or brittle/spoon-shaped nails",
      "Shortness of breath or fast heartbeat while climbing stairs",
      "Dizziness, lightheadedness, or cold hands and feet",
    ],
    causes: [
      "Low dietary iron intake or poor absorption (common in vegetarian diets without vitamin C)",
      "Heavy menstrual bleeding or pregnancy/postpartum blood demand",
      "Vitamin B12 or folate deficiency",
      "Chronic kidney disease, hookworm infection, or hidden stomach ulcers",
    ],
    tests: [
      { name: "Complete Blood Count (CBC)", approxCostInr: "₹250 – ₹450", purpose: "Measures Hemoglobin (Hb), RBC count, and MCV cell size" },
      { name: "Serum Ferritin & Iron Studies", approxCostInr: "₹600 – ₹1,100", purpose: "Confirms true iron storage levels" },
      { name: "Vitamin B12 & Folate", approxCostInr: "₹700 – ₹1,200", purpose: "Rules out nutritional megaloblastic anemia" },
    ],
    treatmentAndCare: [
      "Doctor-prescribed oral iron or B12 supplements (taken with lemon/amla water, never immediately with tea/coffee or milk)",
      "Iron-rich Indian foods: spinach, moringa (drumstick leaves), ragi, jaggery, dates, chana, and eggs/lean meat",
      "Treat the root cause—such as heavy periods, gastritis, or deworming when advised",
    ],
    redFlags: [
      "Severe chest pain, fainting, or extreme breathlessness at rest",
      "Hemoglobin below 7 g/dL (may require urgent hospital evaluation or transfusion)",
      "Black, tarry stools or vomiting blood",
    ],
    faqs: [
      { q: "What is a normal hemoglobin level in India?", a: "Generally 13–17 g/dL for adult men and 12–15 g/dL for non-pregnant women (above 11 g/dL in pregnancy)." },
      { q: "Why should I avoid tea right after iron tablets?", a: "Tannins in tea and coffee block iron absorption in the gut by up to 60%." },
    ],
  },
  {
    slug: "back-pain-sciatica",
    letter: "B",
    name: "Back Pain & Sciatica (Slip Disc)",
    localName: "Kamar Dard / Sciatica",
    category: "Spine & Neurology",
    deptSlug: "neurology",
    deptLabel: "Neurology & Spine Specialists",
    bookSlug: "the-brain-and-spine-handbook",
    bookTitle: "The Brain and Spine Handbook",
    atAGlance:
      "Sciatica is radiating pain that travels from the lower back down one buttock and leg when a spinal nerve root is compressed—most often by a herniated ('slipped') lumbar disc. Over 85% of cases recover without surgery through guided rest, posture care, and physiotherapy.",
    symptoms: [
      "Sharp, shooting, or electric-shock pain from the lower back down one leg",
      "Tingling, pins-and-needles, or numbness in the calf or foot",
      "Pain that worsens with coughing, sneezing, or prolonged sitting",
      "Stiffness in the lower back when bending forward",
    ],
    causes: [
      "Lumbar disc bulge or herniation pressing on the sciatic nerve root",
      "Prolonged slumped sitting, two-wheeler riding on rough roads, or improper heavy lifting",
      "Age-related spinal stenosis or spondylolisthesis",
    ],
    tests: [
      { name: "Lumbar Spine X-Ray", approxCostInr: "₹400 – ₹800", purpose: "Checks bone alignment, disc space narrowing, or fracture" },
      { name: "MRI Lumbosacral Spine", approxCostInr: "₹4,500 – ₹7,500", purpose: "Gold standard to visualize disc bulge and nerve compression" },
    ],
    treatmentAndCare: [
      "Short-term pain & anti-inflammatory medication under medical supervision (avoid long-term self-medication with painkillers)",
      "Supervised core strengthening and McKenzie/physiotherapy exercises once acute pain settles",
      "Use a firm mattress, lumbar support while sitting, and avoid bending forward to lift weights",
    ],
    redFlags: [
      "Sudden loss of bladder or bowel control (Cauda Equina Syndrome — surgical emergency)",
      "Numbness in the groin/saddle area",
      "Progressive foot drop (inability to lift the foot/toes while walking)",
    ],
    faqs: [
      { q: "Does every slip disc need spine surgery?", a: "No. Most patients improve within 4–8 weeks with conservative medicines and physiotherapy. Surgery is reserved for severe weakness, cauda equina, or unrelenting pain." },
    ],
  },
  {
    slug: "cataract",
    letter: "C",
    name: "Cataract (Motiyabind)",
    localName: "Motiyabind",
    category: "Eye Care",
    deptSlug: "ophthalmology",
    deptLabel: "Ophthalmology Specialists",
    bookSlug: "eye-care-guide",
    bookTitle: "A Patient's Guide to Eye Care",
    atAGlance:
      "A cataract is the gradual clouding of the eye's natural clear lens, causing blurry or hazy vision—like looking through a foggy window. It is the leading cause of reversible vision loss in India and is cured permanently with a quick, painless 15-minute phacoemulsification surgery.",
    symptoms: [
      "Cloudy, blurry, or dim vision that glasses no longer fix",
      "Glare and halos around headlights during night driving",
      "Faded or yellowish appearance of colors",
      "Frequent changes in spectacle power",
    ],
    causes: [
      "Natural aging of lens proteins (usually after age 55–60)",
      "Uncontrolled diabetes (accelerates cataracts earlier in life)",
      "Long-term steroid eye drops/tablets or high UV sun exposure",
    ],
    tests: [
      { name: "Slit-Lamp Eye Exam & Refraction", approxCostInr: "₹300 – ₹600", purpose: "Confirms lens clouding and rules out retina issues" },
      { name: "A-Scan / Optical Biometry", approxCostInr: "₹500 – ₹1,200", purpose: "Calculates exact intraocular lens (IOL) power before surgery" },
    ],
    treatmentAndCare: [
      "No eye drops can dissolve a mature cataract—modern micro-incision (Phaco) surgery with foldable IOL implantation is the only permanent cure",
      "Covered under Ayushman Bharat / GJAY (Gopabandhu Jan Arogya Yojana) / state eye programs in empaneled hospitals",
      "Wear UV-protective sunglasses outdoors and control blood sugar before surgery",
    ],
    redFlags: [
      "Sudden severe eye pain, headache, and vomiting (could be acute glaucoma)",
      "Sudden complete vision loss in one eye",
      "Redness, pus discharge, or worsening pain after eye surgery",
    ],
    faqs: [
      { q: "Should I wait for the cataract to 'ripen'?", a: "No. Modern phaco surgery is actually safer and faster before the lens becomes rock-hard." },
    ],
  },
  {
    slug: "dengue-fever",
    letter: "D",
    name: "Dengue Fever",
    localName: "Dengue / Haddi Tod Bukhar",
    category: "Infectious Disease",
    deptSlug: "general-medicine",
    deptLabel: "General Medicine Specialists",
    atAGlance:
      "Dengue is a mosquito-borne viral fever spread by the daytime-biting Aedes aegypti mosquito, especially during and after the monsoon. Most patients recover smoothly with hydration and paracetamol, provided platelet counts and warning signs are monitored closely.",
    symptoms: [
      "Sudden high fever (102°F–104°F) with severe headache and pain behind the eyes",
      "Intense body, muscle, and joint aches",
      "Nausea, vomiting, or loss of appetite",
      "Skin rash appearing 2–5 days after fever starts",
    ],
    causes: [
      "Bite of an infected Aedes mosquito breeding in stagnant clean water (coolers, flowerpots, open buckets)",
    ],
    tests: [
      { name: "Dengue NS1 Antigen Test (Days 1–5)", approxCostInr: "₹600 – ₹1,000", purpose: "Detects dengue early in the first 5 days of fever" },
      { name: "Complete Blood Count (CBC) & Platelets", approxCostInr: "₹250 – ₹450", purpose: "Tracks platelet count and hematocrit (blood concentration)" },
      { name: "Dengue IgM / IgG (After Day 5)", approxCostInr: "₹600 – ₹1,100", purpose: "Confirms dengue antibodies after day 5" },
    ],
    treatmentAndCare: [
      "Aggressive oral hydration: ORS, coconut water, lemon water, clear soups, and buttermilk",
      "Use ONLY Paracetamol for fever—NEVER take Aspirin, Ibuprofen, Diclofenac, or Nimesulide (they trigger dangerous bleeding)",
      "Monitor daily CBC/hematocrit during days 3–7 when fever begins to subside (the critical phase)",
    ],
    redFlags: [
      "Severe abdominal pain or persistent vomiting (unable to keep fluids down)",
      "Bleeding from gums, nose, urine, or black stools",
      "Extreme drowsiness, restlessness, or cold clammy hands/feet",
    ],
    faqs: [
      { q: "Does every low platelet count need a platelet transfusion?", a: "No. Most patients do not need transfusion unless platelets drop very low (<10,000–20,000) or there is active bleeding." },
    ],
  },
  {
    slug: "fatty-liver",
    letter: "F",
    name: "Fatty Liver Disease (MASLD / NAFLD)",
    localName: "Liver Mein Charbi",
    category: "Liver & Digestion",
    deptSlug: "gastroenterology",
    deptLabel: "Gastroenterology Specialists",
    bookSlug: "defeating-diabetes",
    bookTitle: "Defeating Diabetes",
    atAGlance:
      "Fatty liver means excess fat (more than 5%) has built up inside liver cells. Today, non-alcoholic fatty liver—driven by belly fat, refined carbs, and diabetes—is one of India's fastest-growing silent conditions, and Grade 1–2 is completely reversible with lifestyle changes.",
    symptoms: [
      "Often completely silent (discovered accidentally on an ultrasound)",
      "Mild heaviness or dull ache in the upper right abdomen",
      "Unexplained fatigue or sluggishness",
    ],
    causes: [
      "Insulin resistance, pre-diabetes, and Type 2 diabetes",
      "Excess belly fat, sugary drinks, deep-fried snacks, and refined flour (maida)",
      "Alcohol intake (Alcoholic Fatty Liver) or high triglycerides",
    ],
    tests: [
      { name: "Ultrasound Whole Abdomen", approxCostInr: "₹800 – ₹1,500", purpose: "Detects Grade 1, 2, or 3 fatty infiltration of the liver" },
      { name: "Liver Function Test (LFT)", approxCostInr: "₹450 – ₹800", purpose: "Checks SGOT (AST), SGPT (ALT), and bilirubin" },
      { name: "FibroScan (Liver Elastography)", approxCostInr: "₹2,500 – ₹4,500", purpose: "Measures liver stiffness/fibrosis without biopsy" },
    ],
    treatmentAndCare: [
      "Losing 5%–10% of body weight steadily reverses liver fat and inflammation",
      "Cut sugar, fruit juices, sweets, and white rice/maida excess; increase dal, vegetables, salads, and protein",
      "Brisk walking 30–45 minutes daily + strength training twice a week; stop alcohol completely",
    ],
    redFlags: [
      "Yellow eyes or skin (jaundice)",
      "Swelling of the abdomen (ascites) or feet",
      "Vomiting blood or severe confusion",
    ],
    faqs: [
      { q: "Can Grade 1 or Grade 2 fatty liver be cured?", a: "Yes! Consistent weight loss, sugar control, and daily exercise can completely clear fat from the liver within 6–12 months." },
    ],
  },
  {
    slug: "gestational-diabetes",
    letter: "G",
    name: "Gestational Diabetes (Pregnancy Sugar)",
    localName: "Pregnancy Mein Sugar",
    category: "Maternity & Endocrine",
    deptSlug: "obstetrics-gynaecology",
    deptLabel: "Obs & Gynae Specialists",
    bookSlug: "pregnancy-and-motherhood",
    bookTitle: "Pregnancy and Motherhood",
    atAGlance:
      "Gestational Diabetes Mellitus (GDM) is high blood sugar that first appears during pregnancy because placental hormones block insulin action. With timely screening (OGTT), Indian home diet adjustments, and sugar monitoring, mothers deliver healthy babies safely.",
    symptoms: [
      "Usually causes NO obvious symptoms—which is why universal screening at 24–28 weeks is mandatory",
      "Occasional excess thirst or frequent urination",
    ],
    causes: [
      "Pregnancy hormones causing insulin resistance",
      "Family history of diabetes, PCOS, or higher maternal weight",
    ],
    tests: [
      { name: "75g Oral Glucose Tolerance Test (OGTT)", approxCostInr: "₹250 – ₹500", purpose: "Standard DIPSI/WHO test to diagnose GDM in pregnancy" },
      { name: "Fasting & 2-Hour Post-Meal Sugar", approxCostInr: "₹150 – ₹300", purpose: "Tracks daily sugar control (Fasting <95, 2-hr <120 mg/dL)" },
    ],
    treatmentAndCare: [
      "Split meals into 3 small meals + 3 healthy snacks; pair roti/rice with dal, curd, paneer, or vegetables",
      "Gentle 15-minute walk after meals (if cleared by your obstetrician)",
      "Metformin or safe pregnancy insulin if diet alone does not keep sugars in target range",
    ],
    redFlags: [
      "Reduced baby movements",
      "Sudden severe headache, blurred vision, or high blood pressure",
      "Dizziness, sweating, or blood sugar below 70 mg/dL if on insulin",
    ],
    faqs: [
      { q: "Will gestational diabetes go away after delivery?", a: "Usually yes, right after delivery—though mothers should re-test at 6–12 weeks postpartum and maintain a healthy lifestyle." },
    ],
  },
  {
    slug: "hypertension",
    letter: "H",
    name: "Hypertension (High Blood Pressure)",
    localName: "High BP",
    category: "Cardiology & Heart",
    deptSlug: "cardiology",
    deptLabel: "Cardiology Specialists",
    bookSlug: "the-silent-killer-hypertension",
    bookTitle: "The Silent Killer: Hypertension",
    atAGlance:
      "Hypertension means the force of blood pushing against artery walls stays consistently too high (≥140/90 mmHg). Known as the 'Silent Killer' because it rarely causes symptoms, controlling BP protects your heart, brain, kidneys, and eyes.",
    symptoms: [
      "Usually ZERO symptoms for years",
      "Occasional morning back-of-head headache, dizziness, or nosebleeds when severely elevated",
    ],
    causes: [
      "High salt (pickle, papad, packaged snacks), stress, poor sleep, and sedentary lifestyle",
      "Family history, obesity, kidney disease, or thyroid imbalance",
    ],
    tests: [
      { name: "Digital / Clinic BP Monitoring", approxCostInr: "₹0 – ₹200", purpose: "Confirms average BP across 2–3 calm readings" },
      { name: "ECG, Kidney Function (KFT) & Lipid Profile", approxCostInr: "₹900 – ₹1,600", purpose: "Checks heart strain, cholesterol, and kidney protection" },
    ],
    treatmentAndCare: [
      "Limit salt to <5g (1 teaspoon) per day; avoid pickles, papad, and salted chips",
      "Take prescribed BP medicines EVERY day—never stop just because your reading looks normal",
      "30 minutes brisk walking, weight control, and stress reduction",
    ],
    redFlags: [
      "BP ≥180/120 mmHg with chest pain, breathlessness, or severe headache",
      "Facial drooping, arm weakness, or slurred speech (Stroke)",
    ],
    faqs: [
      { q: "Can I stop my BP tablet once my reading is 120/80?", a: "No! The reading is 120/80 because the medicine is working. Never stop without your doctor's supervision." },
    ],
  },
  {
    slug: "jaundice-hepatitis",
    letter: "J",
    name: "Jaundice & Viral Hepatitis",
    localName: "Piliya / Kamila",
    category: "Liver & Digestion",
    deptSlug: "gastroenterology",
    deptLabel: "Gastroenterology Specialists",
    atAGlance:
      "Jaundice is a yellow discoloration of the eyes and skin caused by high bilirubin in the blood. In India, Hepatitis A and E (spread by contaminated water/street food) are common acute causes, while gallstones or Hepatitis B/C also require medical testing.",
    symptoms: [
      "Yellowing of the whites of the eyes and skin",
      "Dark tea-colored urine and pale/clay-colored stools",
      "Loss of appetite, nausea, and extreme fatigue",
    ],
    causes: [
      "Viral Hepatitis A or E from contaminated water or unhygienic food",
      "Hepatitis B or C infection, alcohol, or drug-induced liver injury",
      "Gallstones blocking the bile duct",
    ],
    tests: [
      { name: "Liver Function Test (LFT)", approxCostInr: "₹450 – ₹800", purpose: "Measures total/direct bilirubin and SGOT/SGPT enzymes" },
      { name: "Ultrasound Abdomen", approxCostInr: "₹800 – ₹1,500", purpose: "Rules out gallstones or bile duct obstruction" },
      { name: "Hepatitis Viral Panel (A, B, C, E)", approxCostInr: "₹1,200 – ₹2,500", purpose: "Identifies the exact viral cause" },
    ],
    treatmentAndCare: [
      "Rest, clean boiled water, and light carbohydrate-rich home food (khichdi, dalia, fruits)",
      "STRICTLY avoid unverified herbal/quack powders or alcohol—they can trigger acute liver failure",
    ],
    redFlags: [
      "Drowsiness, confusion, or slurred speech (Hepatic Encephalopathy — ICU emergency)",
      "Bleeding gums or easy bruising",
      "High fever with severe right upper belly pain and chills",
    ],
    faqs: [
      { q: "Should jaundice patients eat only boiled food with zero fat forever?", a: "No. Light, balanced home food with normal nutrition helps the liver heal faster; only heavy fried foods and alcohol should be avoided." },
    ],
  },
  {
    slug: "kidney-stones",
    letter: "K",
    name: "Kidney Stones (Renal Calculi)",
    localName: "Gurde Ki Pathri",
    category: "Kidney & Urology",
    deptSlug: "nephrology",
    deptLabel: "Nephrology & Urology Specialists",
    bookSlug: "defeating-kidney-disease",
    bookTitle: "Defeating Kidney Disease",
    atAGlance:
      "Kidney stones are hard mineral crystals (most commonly calcium oxalate) that form in the kidneys when urine becomes concentrated. Small stones (<5 mm) often pass naturally with high water intake and medical expulsive therapy, while larger stones can be cleared without open surgery.",
    symptoms: [
      "Sudden, severe colicky pain in the flank/back radiating to the lower belly or groin",
      "Pink, red, or brown blood in the urine",
      "Burning sensation while urinating or frequent urge to pass urine",
      "Nausea and vomiting during pain episodes",
    ],
    causes: [
      "Low water intake, especially in hot Indian summers",
      "High salt, excess animal protein, or high-oxalate foods without adequate hydration",
      "Recurrent UTIs or family history of stones",
    ],
    tests: [
      { name: "Ultrasound KUB (Kidney, Ureter, Bladder)", approxCostInr: "₹800 – ₹1,400", purpose: "Detects stone size and kidney swelling (hydronephrosis)" },
      { name: "Urine Routine & Microscopy", approxCostInr: "₹150 – ₹300", purpose: "Checks blood cells, crystals, and infection" },
      { name: "NCCT KUB (Non-Contrast CT)", approxCostInr: "₹3,500 – ₹5,500", purpose: "Pinpoints exact stone size and ureter location" },
    ],
    treatmentAndCare: [
      "Drink 2.5–3.5 liters of water daily so urine stays pale yellow",
      "Doctor-prescribed pain relief and alpha-blockers for small stones (<5 mm)",
      "Minimally invasive procedures (URS, RIRS, PCNL) for larger or obstructing stones",
    ],
    redFlags: [
      "Fever and chills with flank pain (infected obstructed kidney — urgent emergency)",
      "Complete inability to pass urine",
      "Uncontrolled vomiting or pain unresponsive to medicines",
    ],
    faqs: [
      { q: "Do kidney stones mean I must stop drinking milk?", a: "No! Normal dietary calcium actually binds oxalate in the gut and helps prevent stones. Avoid excess salt instead." },
    ],
  },
  {
    slug: "migraine",
    letter: "M",
    name: "Migraine & Chronic Headaches",
    localName: "Adhkapari / Migraine",
    category: "Neurology",
    deptSlug: "neurology",
    deptLabel: "Neurology Specialists",
    bookSlug: "the-brain-and-spine-handbook",
    bookTitle: "The Brain and Spine Handbook",
    atAGlance:
      "Migraine is a recurring neurological headache disorder—not 'just tension' or acidity—typically causing throbbing one-sided pain with nausea and sensitivity to light or sound. Identifying triggers and using doctor-guided preventive care dramatically reduces attacks.",
    symptoms: [
      "Moderate-to-severe throbbing headache (often one-sided, lasting 4–72 hours)",
      "Nausea, vomiting, and sensitivity to bright light or loud noise",
      "Visual 'aura' (flashing zig-zag lines or blind spots) before pain in some people",
    ],
    causes: [
      "Skipped meals/fasting, dehydration, or irregular sleep",
      "Bright summer sunlight, strong perfumes, or excessive screen glare",
      "Hormonal shifts (menstrual migraines) and stress let-down",
    ],
    tests: [
      { name: "Clinical Neurological Exam", approxCostInr: "OPD Consult", purpose: "Migraine is diagnosed clinically; scans aren't needed in typical cases" },
      { name: "MRI / CT Brain (Only if Red Flags)", approxCostInr: "₹2,500 – ₹6,500", purpose: "Ordered only if sudden/unusual neurological signs exist" },
    ],
    treatmentAndCare: [
      "Take prescribed acute migraine medicine at the VERY first sign of an attack",
      "Keep a trigger diary, eat meals on time, stay hydrated, and maintain fixed sleep hours",
      "Preventive daily medication if attacks occur more than 4 days per month",
    ],
    redFlags: [
      "Sudden 'thunderclap' worst headache of life reaching peak in seconds",
      "Headache with fever, stiff neck, confusion, or weakness on one side",
      "New severe headache starting after age 50",
    ],
    faqs: [
      { q: "Should I keep taking over-the-counter painkillers every week?", a: "No. Taking painkillers >10 days/month causes Medication Overuse Headaches, making migraines worse." },
    ],
  },
  {
    slug: "pcos",
    letter: "P",
    name: "PCOS (Polycystic Ovary Syndrome)",
    localName: "PCOS / Hormonal Imbalance",
    category: "Women's Health & Fertility",
    deptSlug: "obstetrics-gynaecology",
    deptLabel: "Obs & Gynae & Fertility Specialists",
    bookSlug: "the-complete-fertility-guide",
    bookTitle: "The Complete Fertility Guide",
    atAGlance:
      "PCOS is a common hormonal and metabolic condition in reproductive-age women involving irregular ovulation, insulin resistance, and elevated androgen levels. Even a 5%–7% weight reduction and balanced Indian diet can restore regular cycles and fertility.",
    symptoms: [
      "Irregular, delayed, or missed menstrual periods",
      "Acne, oily skin, unwanted facial/chin hair, or scalp hair thinning",
      "Weight gain around the waist and difficulty conceiving",
    ],
    causes: [
      "Insulin resistance driving excess ovarian androgen production",
      "Genetic predisposition combined with sedentary habits and high-sugar/refined-carb diets",
    ],
    tests: [
      { name: "Pelvic Ultrasound", approxCostInr: "₹800 – ₹1,500", purpose: "Evaluates ovarian follicles and uterine lining" },
      { name: "Hormone Panel (LH, FSH, TSH, Prolactin, Testosterone)", approxCostInr: "₹1,500 – ₹2,800", purpose: "Rules out thyroid/prolactin issues and confirms PCOS" },
      { name: "Fasting Sugar / HbA1c / Insulin", approxCostInr: "₹500 – ₹1,000", purpose: "Checks underlying insulin resistance" },
    ],
    treatmentAndCare: [
      "45 minutes of daily brisk walking/strength training + high-protein, low-GI Indian diet (millets, sprouts, dal, vegetables)",
      "Cycle regulation or ovulation support prescribed by your gynecologist when planning pregnancy",
    ],
    redFlags: [
      "Missed periods for >3–4 months without pregnancy (needs evaluation to protect uterine lining)",
      "Very heavy, prolonged menstrual bleeding causing dizziness",
    ],
    faqs: [
      { q: "Can women with PCOS get pregnant naturally?", a: "Yes! Many women with PCOS conceive naturally once lifestyle, insulin sensitivity, and ovulation are supported." },
    ],
  },
  {
    slug: "stroke",
    letter: "S",
    name: "Stroke (Brain Attack — F.A.S.T.)",
    localName: "Lakwa / Paralysis / Brain Stroke",
    category: "Neurology Emergency",
    deptSlug: "neurology",
    deptLabel: "Neurology & Neurosurgery Specialists",
    bookSlug: "the-nerve-muscle-and-movement-handbook",
    bookTitle: "The Nerve, Muscle & Movement Handbook",
    atAGlance:
      "A stroke occurs when blood flow to part of the brain is blocked (ischemic stroke) or a blood vessel bursts (hemorrhagic stroke). Every minute counts: reaching a CT-equipped stroke hospital within the 4.5-hour Golden Window can save brain function and reverse paralysis.",
    symptoms: [
      "F — Face drooping on one side when asked to smile",
      "A — Arm weakness or numbness (one arm drifts down when both are raised)",
      "S — Speech difficulty (slurred words or inability to understand)",
      "T — Time to call 108 Ambulance immediately",
    ],
    causes: [
      "Uncontrolled high blood pressure (most common cause in India)",
      "Diabetes, high cholesterol, smoking, and atrial fibrillation (irregular heartbeat)",
    ],
    tests: [
      { name: "Urgent Non-Contrast CT Brain", approxCostInr: "₹2,000 – ₹3,500", purpose: "Immediately distinguishes clot stroke from bleeding stroke" },
      { name: "CT Angiography / MRI Brain", approxCostInr: "₹5,000 – ₹9,000", purpose: "Locates blocked brain arteries for clot-buster or thrombectomy" },
    ],
    treatmentAndCare: [
      "Immediate hospital admission: clot-busting thrombolysis within 4.5 hours for eligible ischemic strokes",
      "Early physiotherapy, speech therapy, swallow safety, and bedsore prevention",
    ],
    redFlags: [
      "ANY sudden facial droop, one-sided weakness, slurred speech, or sudden loss of balance/vision — call 108 immediately (do NOT wait for morning)",
    ],
    faqs: [
      { q: "Should I give aspirin or home massage at home during a stroke?", a: "NO! Never give aspirin before a CT scan—if it is a bleeding stroke, aspirin worsens bleeding. Rush straight to a hospital." },
    ],
  },
  {
    slug: "thyroid-disorders",
    letter: "T",
    name: "Thyroid Disorders (Hypo & Hyperthyroidism)",
    localName: "Thyroid Bimari",
    category: "Endocrinology & Metabolic",
    deptSlug: "endocrinology",
    deptLabel: "Endocrinology & Medicine Specialists",
    atAGlance:
      "Your thyroid gland controls body metabolism, energy, heart rate, and fertility. Hypothyroidism (underactive thyroid, high TSH) slows the body down, while hyperthyroidism (overactive, low TSH) speeds it up—both are easily controlled with a tiny daily tablet.",
    symptoms: [
      "Hypothyroid: Weight gain, fatigue, cold intolerance, dry skin, hair fall, heavy/irregular periods",
      "Hyperthyroid: Unexplained weight loss, fast heartbeat/palpitations, hand tremors, heat intolerance",
    ],
    causes: [
      "Autoimmune thyroiditis (Hashimoto's or Graves' disease)",
      "Iodine imbalance or family history",
    ],
    tests: [
      { name: "TSH (Thyroid Stimulating Hormone)", approxCostInr: "₹250 – ₹450", purpose: "Primary screening test for thyroid balance" },
      { name: "Free T3, Free T4 & Anti-TPO", approxCostInr: "₹800 – ₹1,600", purpose: "Confirms hormone levels and autoimmune cause" },
    ],
    treatmentAndCare: [
      "Hypothyroid: Take Levothyroxine early morning on an empty stomach with plain water, waiting 30–45 minutes before tea/breakfast",
      "Check TSH every 3–6 months (or every 4–6 weeks during pregnancy!)",
    ],
    redFlags: [
      "Rapidly growing neck lump, difficulty swallowing, or hoarse voice",
      "Very fast irregular heartbeat with chest pain or severe confusion",
    ],
    faqs: [
      { q: "Do I have to avoid cabbage and cauliflower forever with thyroid?", a: "No. Normal cooked amounts of cabbage/cauliflower are safe; just avoid eating large quantities raw every day." },
    ],
  },
  {
    slug: "type-2-diabetes",
    letter: "T",
    name: "Type 2 Diabetes",
    localName: "Madhumeha / Sugar",
    category: "Diabetes & Metabolic",
    deptSlug: "endocrinology",
    deptLabel: "Diabetes & Endocrine Specialists",
    bookSlug: "the-diabetes-lifestyle-blueprint",
    bookTitle: "The Diabetes Lifestyle Blueprint",
    atAGlance:
      "Type 2 diabetes occurs when body cells become resistant to insulin, causing blood sugar (glucose) to stay high. With Indian kitchen nutrition, daily muscle movement, and modern protective medicines, people with diabetes can live long, complication-free lives.",
    symptoms: [
      "Frequent urination (especially waking up at night) and excessive thirst",
      "Unexplained fatigue, blurred vision, or slow-healing foot cuts",
      "Often silent in early stages (Pre-Diabetes)",
    ],
    causes: [
      "Insulin resistance linked to abdominal fat, refined carbs, stress, and poor sleep",
      "Strong South Asian genetic predisposition",
    ],
    tests: [
      { name: "HbA1c (3-Month Average Sugar)", approxCostInr: "₹400 – ₹700", purpose: "Measures average blood sugar over the past 90 days (target <7%)" },
      { name: "Fasting & Post-Prandial (PP) Glucose", approxCostInr: "₹120 – ₹250", purpose: "Checks daily fasting and 2-hour post-meal spikes" },
      { name: "Annual Eye, Kidney (Urine ACR) & Foot Check", approxCostInr: "₹800 – ₹1,400", purpose: "Detects silent complications early" },
    ],
    treatmentAndCare: [
      "Plate Method: Half plate non-starchy vegetables/salad, quarter protein (dal/paneer/fish/eggs), quarter whole grains",
      "15-minute post-meal walks + strength exercise; never walk barefoot (daily foot inspection)",
    ],
    redFlags: [
      "Blood sugar below 70 mg/dL with sweating, shaking, or confusion (Hypoglycemia — take 15g glucose/sugar immediately)",
      "Blood sugar >300 mg/dL with vomiting, rapid breathing, or drowsiness",
    ],
    faqs: [
      { q: "Can a person with diabetes eat fruits like mango or banana?", a: "In controlled portions (e.g., 1 small slice or half banana paired with nuts, not juice) if HbA1c is well controlled—check with your doctor." },
    ],
  },
  {
    slug: "uti",
    letter: "U",
    name: "Urinary Tract Infection (UTI)",
    localName: "Peshab Mein Jalan",
    category: "Kidney & Urology",
    deptSlug: "nephrology",
    deptLabel: "Urology & Medicine Specialists",
    atAGlance:
      "A UTI is a bacterial infection of the bladder or urinary tract, very common in women, elderly patients, and people with diabetes. A urine culture before starting antibiotics ensures the right medicine cures it completely without recurrence.",
    symptoms: [
      "Burning or stinging pain while passing urine",
      "Frequent, urgent need to urinate with only small amounts passed",
      "Cloudy, foul-smelling urine or lower abdominal heaviness",
    ],
    causes: [
      "Holding urine for long hours or poor hydration",
      "Uncontrolled diabetes (sugar in urine feeds bacteria)",
      "Wiping back-to-front or incomplete bladder emptying",
    ],
    tests: [
      { name: "Urine Routine & Microscopy", approxCostInr: "₹150 – ₹300", purpose: "Detects pus cells and nitrites quickly" },
      { name: "Urine Culture & Sensitivity", approxCostInr: "₹500 – ₹900", purpose: "Identifies exact bacteria and the right antibiotic" },
    ],
    treatmentAndCare: [
      "Complete the full prescribed antibiotic course (never stop after 1–2 days even if burning stops)",
      "Increase water intake and avoid holding urine",
    ],
    redFlags: [
      "High fever with chills and back/flank pain (kidney infection / pyelonephritis)",
      "Confusion or sudden weakness in an elderly person",
      "UTI during pregnancy (must be treated promptly)",
    ],
    faqs: [
      { q: "Can I just take an antibiotic from the medical store without a urine test?", a: "No. Self-medicating creates antibiotic resistance and masks kidney infections; always give a urine sample first." },
    ],
  },
];

export function getConditionBySlug(slug: string): V3ConditionGuide | undefined {
  return V3_CONDITION_GUIDES.find((c) => c.slug === slug);
}
