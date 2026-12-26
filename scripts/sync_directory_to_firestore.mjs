/**
 * Safe-Merge Directory Sync Script:
 * Uploads src/data/seed_doctors.json (227 doctors from VIMSAR & Kishori Global)
 * to Firestore `directory` collection WITHOUT overwriting `verifiedByDoctor: true` profiles.
 *
 * Usage: node scripts/sync_directory_to_firestore.mjs
 */
import fs from "fs";
import path from "path";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.resolve("serviceAccountKey.json");
if (!fs.existsSync(saPath)) {
  console.error("Missing serviceAccountKey.json. Set GOOGLE_APPLICATION_CREDENTIALS or place serviceAccountKey.json in project root.");
  process.exit(1);
}

initializeApp({ credential: cert(JSON.parse(fs.readFileSync(saPath, "utf-8"))) });
const db = getFirestore();

const doctors = JSON.parse(fs.readFileSync(path.resolve("src/data/seed_doctors.json"), "utf-8"));
let created = 0;
let merged = 0;
let skippedVerified = 0;

for (const docData of doctors) {
  const ref = db.collection("directory").doc(docData.id);
  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set(docData);
    created++;
  } else {
    const existing = snap.data() || {};
    const slugs = Array.from(new Set([...(existing.hospitalSlugs || []), ...(docData.hospitalSlugs || [])]));
    if (existing.verifiedByDoctor === true) {
      // Never overwrite verified doctor bio/photo; only ensure hospitalSlugs are linked
      await ref.set({ hospitalSlugs: slugs }, { merge: true });
      skippedVerified++;
    } else {
      await ref.set({ ...docData, hospitalSlugs: slugs }, { merge: true });
      merged++;
    }
  }
}

console.log(`Sync complete -> Created: ${created}, Merged: ${merged}, Preserved Verified: ${skippedVerified}`);
