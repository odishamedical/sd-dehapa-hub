/**
 * Controlled Firebase Auth Custom Claims Sync Script (Prepared for Stage H2-B1B-2 Cutover)
 * Supports Google Cloud Shell Application Default Credentials (no permanent private keys).
 * Dry-run by default. Never modifies production unless --apply --confirm-production are passed.
 */
import { initializeApp, applicationDefault, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const apply = process.argv.includes("--apply");
const confirmProd = process.argv.includes("--confirm-production");
const projectId =
  process.env.GOOGLE_CLOUD_PROJECT ||
  process.env.FIREBASE_ADMIN_PROJECT_ID ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

if (!projectId) {
  throw new Error("Missing projectId (GOOGLE_CLOUD_PROJECT / FIREBASE_ADMIN_PROJECT_ID).");
}
if (projectId === "sd-auth-center" && !confirmProd) {
  throw new Error("Refusing to touch sd-auth-center without explicit --confirm-production flag.");
}

const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

const app = getApps().length
  ? getApps()[0]
  : initializeApp({
      credential: clientEmail && privateKey ? cert({ projectId, clientEmail, privateKey }) : applicationDefault(),
      projectId,
    });

async function main() {
  const db = getFirestore(app);
  const auth = getAuth(app);
  const snap = await db.collection("admin_users").get();

  console.log(`[${projectId}] Found ${snap.size} admin_users documents (apply=${apply}).`);
  for (const doc of snap.docs) {
    const data = doc.data();
    if (data.active === false || !data.role) continue;
    const claims = {
      role: data.role,
      assignedDistricts: Array.isArray(data.assignedDistricts) ? data.assignedDistricts : [],
      canAccessProviderPayouts: Boolean(data.canAccessProviderPayouts || data.role === "finance_officer"),
    };
    console.log(` -> UID ${doc.id}: claims=${JSON.stringify(claims)}`);
    if (apply) {
      await auth.setCustomUserClaims(doc.id, claims);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
