/**
 * Sync VIMSAR Directory (vimsar_master.json) to Firebase Firestore `directory` collection.
 * Usage:
 *   node scripts/sync-vimsar.js "e:\sd-mindset novel\VIMSAR_Directory\vimsar_master.json"
 */
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env.local") });
const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, serverTimestamp } = require("firebase/firestore");

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "sd-auth-center",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

async function main() {
  const jsonPath = process.argv[2] || path.join("e:\\sd-mindset novel", "VIMSAR_Directory", "vimsar_master.json");
  if (!fs.existsSync(jsonPath)) {
    console.error("Missing JSON file:", jsonPath);
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  for (const m of data.members || []) {
    await setDoc(
      doc(db, "directory", m.id),
      {
        name: m.name,
        category: m.category || "Doctor",
        subCategory: m.department,
        specialty: m.department,
        department: m.department,
        qualification: m.qualification,
        designation: m.designation,
        institution: m.institution,
        institutionSlug: m.institutionSlug,
        memberRole: m.memberRole,
        batchYear: m.batchYear,
        currentHospital: m.currentHospital,
        city: m.city,
        district: m.district,
        state: m.state,
        country: m.country,
        opdTimings: m.opdTimings,
        whatsappBookingNumber: m.whatsappBookingNumber,
        teleconsultEnabled: !!m.teleconsultEnabled,
        verified: !!m.verified,
        about: m.about,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    console.log("Synced:", m.id, "->", m.name);
  }
  console.log("Done syncing VIMSAR members to Firestore.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
