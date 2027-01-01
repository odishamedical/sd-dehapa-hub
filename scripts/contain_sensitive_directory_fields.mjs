/**
 * Controlled Sensitive-Data Containment Script (Prepared for Stage H2-B1B-2 Cutover)
 * Run inside Google Cloud Shell (ADC) on project sd-auth-center.
 * Dry-run by default. Never logs or prints sensitive field values.
 */
import { initializeApp, applicationDefault, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const apply = process.argv.includes("--apply");
const confirmProd = process.argv.includes("--confirm-production");
const projectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.FIREBASE_ADMIN_PROJECT_ID || "sd-auth-center";

if (projectId === "sd-auth-center" && !confirmProd) {
  throw new Error("Refusing to run against sd-auth-center without --confirm-production.");
}

const app = getApps().length
  ? getApps()[0]
  : initializeApp({ credential: applicationDefault(), projectId });

const SENSITIVE_KEYS = [
  "accountNumber",
  "accountName",
  "bankName",
  "ifscCode",
  "bankAccountNumber",
  "bankAccountName",
  "bankIfscCode",
  "dob",
  "maritalStatus",
];

async function main() {
  const db = getFirestore(app);
  const snap = await db.collection("directory").get();
  let affected = 0;

  for (const doc of snap.docs) {
    const data = doc.data();
    const foundKeys = SENSITIVE_KEYS.filter(
      (k) => data[k] !== undefined && String(data[k]).trim() !== ""
    );
    if (foundKeys.length === 0) continue;
    affected++;
    console.log(`[${doc.id}] Found ${foundKeys.length} sensitive key(s): ${foundKeys.join(", ")} (values redacted)`);

    if (apply) {
      const privatePayload = {
        providerId: doc.id,
        ...(data.ownerUid ? { ownerUid: data.ownerUid } : {}),
        relocatedFromDirectoryAt: FieldValue.serverTimestamp(),
      };
      for (const k of foundKeys) {
        privatePayload[k] = data[k];
      }
      await db.collection("provider_private_profiles").doc(doc.id).set(privatePayload, { merge: true });

      const deletes = {};
      for (const k of SENSITIVE_KEYS) {
        if (data[k] !== undefined) deletes[k] = FieldValue.delete();
      }
      await doc.ref.update(deletes);
    }
  }
  console.log(`Done (apply=${apply}). Total affected directory docs: ${affected}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
