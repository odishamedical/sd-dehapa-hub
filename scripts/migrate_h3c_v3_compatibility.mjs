import { initializeApp, applicationDefault, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const MIGRATION_VERSION = "h3d-v3-compat-2";
const VALID_PUB = new Set(["draft", "published", "archived"]);
const VALID_CLAIM = new Set(["unclaimed", "pending", "claimed"]);
const VALID_CRED = new Set(["unverified", "pending_review", "verified", "suspended"]);

/**
 * Compute non-destructive, idempotent V3 compatibility patch and rollback manifest.
 * @param {Record<string, any>} data - Current directory document fields
 * @param {{ approvedClaimOwner?: string | null, hasPendingClaim?: boolean }} claimContext
 */
export function computeDirectoryV3Backfill(data = {}, claimContext = {}) {
  const patch = {};
  const originalPresence = {};
  const originalValues = {};
  const appliedValues = {};

  const recordField = (key, nextVal) => {
    originalPresence[key] = Object.prototype.hasOwnProperty.call(data, key);
    originalValues[key] = originalPresence[key] ? data[key] : null;
    patch[key] = nextVal;
    appliedValues[key] = nextVal;
  };

  // Task 2: Publication compatibility (never auto-publish unapproved; never treat adminLocked as permanent archive)
  if (!VALID_PUB.has(data.publicationStatus)) {
    const isLegitPublished =
      data.isPublished === true &&
      data.adminLocked !== true &&
      data.isDeleted !== true &&
      data.status !== "rejected" &&
      data.status !== "hidden";
    recordField("publicationStatus", isLegitPublished ? "published" : "draft");
  }

  // Task 1: Ownership requires trusted claim approval evidence (never auto-claim from ownerUid alone)
  if (!VALID_CLAIM.has(data.claimStatus)) {
    const ownerUid = typeof data.ownerUid === "string" ? data.ownerUid.trim() : "";
    const hasTrustedAdminFlag = data.claimVerifiedByAdmin === true && Boolean(data.claimApprovedAt) && Boolean(ownerUid);
    const matchesApprovedClaim = Boolean(claimContext.approvedClaimOwner) && claimContext.approvedClaimOwner === ownerUid;

    if (hasTrustedAdminFlag || matchesApprovedClaim) {
      recordField("claimStatus", "claimed");
    } else if (claimContext.hasPendingClaim || ownerUid.length > 0) {
      recordField("claimStatus", "pending");
    } else {
      recordField("claimStatus", "unclaimed");
    }
  }

  // Never auto-verify doctors without explicit reviewer evidence
  if (!VALID_CRED.has(data.credentialStatus)) {
    recordField("credentialStatus", "unverified");
  }

  if (typeof data.isDeleted !== "boolean") {
    recordField("isDeleted", false);
  }

  return {
    patch,
    originalPresence,
    originalValues,
    appliedValues,
    needsUpdate: Object.keys(patch).length > 0,
  };
}

/**
 * Transactional, concurrency-safe rollback for a migration run.
 * Preserves any fields modified concurrently by users/admins after migration.
 */
export async function rollbackMigrationRun(db, runId) {
  const rbSnap = await db.collection("migration_runs").doc(runId).collection("rollbacks").get();
  let revertedDocs = 0;
  let preservedConcurrentFields = 0;

  for (const rbDoc of rbSnap.docs) {
    const rb = rbDoc.data();
    const targetRef = db.collection("directory").doc(rb.docId);

    await db.runTransaction(async (tx) => {
      const currentSnap = await tx.get(targetRef);
      if (!currentSnap.exists) return;
      const current = currentSnap.data() || {};

      const revertPatch = {};
      for (const [field, appliedVal] of Object.entries(rb.appliedValues || {})) {
        // Only revert if the field still holds the exact migrated value (no newer user/admin edit)
        if (current[field] !== appliedVal) {
          preservedConcurrentFields++;
          continue;
        }
        if (rb.originalPresence?.[field]) {
          revertPatch[field] = rb.originalValues[field];
        } else {
          revertPatch[field] = FieldValue.delete();
        }
      }

      if (current.migrationVersion === rb.migrationVersion) {
        revertPatch.migrationVersion = FieldValue.delete();
      }

      if (Object.keys(revertPatch).length > 0) {
        tx.update(targetRef, revertPatch);
        revertedDocs++;
      }
    });
  }

  await db.collection("migration_runs").doc(runId).set(
    {
      status: "rolled_back",
      revertedDocs,
      preservedConcurrentFields,
      rolledBackAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { runId, revertedDocs, preservedConcurrentFields };
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const rollbackArg = args.find((a) => a.startsWith("--rollback="));
  const allowProd = args.includes("--allow-production");
  const failAfterArg = args.find((a) => a.startsWith("--simulate-fail-after="));
  const failAfter = failAfterArg && args.includes("--allow-test-fault") ? Number(failAfterArg.split("=")[1]) : Infinity;

  const projArg = args.find((a) => a.startsWith("--confirm-project="));
  const projectId = projArg ? projArg.split("=")[1] : process.env.FIREBASE_PROJECT_ID || "sd-dehapa-v3-staging";

  if ((apply || rollbackArg) && projectId === "sd-auth-center" && !allowProd) {
    throw new Error("Refusing to write to sd-auth-center without explicit --allow-production flag.");
  }

  if (!getApps().length) {
    if (process.env.FIRESTORE_EMULATOR_HOST) {
      initializeApp({ projectId });
    } else {
      initializeApp({ credential: applicationDefault(), projectId });
    }
  }

  const dbArg = args.find((a) => a.startsWith("--database="));
  const databaseId = dbArg ? dbArg.split("=")[1] : "(default)";
  if (databaseId !== "(default)") {
    throw new Error(`Refusing target database '${databaseId}': only '(default)' is permitted.`);
  }

  const db = getFirestore();

  if (rollbackArg) {
    const runId = rollbackArg.split("=")[1];
    const res = await rollbackMigrationRun(db, runId);
    console.log(JSON.stringify({ mode: "ROLLBACK", projectId, databaseId, ...res }));
    return;
  }

  // Load profile_claims to verify trusted ownership evidence
  const claimsSnap = await db.collection("profile_claims").get();
  const approvedClaimsByProvider = new Map();
  const pendingClaimProviders = new Set();
  for (const c of claimsSnap.docs) {
    const cd = c.data() || {};
    const pid = cd.providerId;
    if (!pid) continue;
    const claimant = cd.applicantUid || cd.claimantUid;
    if (cd.status === "approved" && claimant) {
      approvedClaimsByProvider.set(pid, claimant);
    } else if (cd.status === "pending") {
      pendingClaimProviders.add(pid);
    }
  }

  const snap = await db.collection("directory").get();
  let scanned = 0;
  let toUpdate = 0;
  let alreadyCompliant = 0;
  const stats = { published: 0, draft: 0, archived: 0, claimed: 0, pending: 0, unclaimed: 0, unverified: 0 };
  const pendingWrites = [];

  for (const docSnap of snap.docs) {
    scanned++;
    const data = docSnap.data() || {};
    const claimContext = {
      approvedClaimOwner: approvedClaimsByProvider.get(docSnap.id) || null,
      hasPendingClaim: pendingClaimProviders.has(docSnap.id),
    };
    const computed = computeDirectoryV3Backfill(data, claimContext);
    if (!computed.needsUpdate) {
      alreadyCompliant++;
      continue;
    }
    toUpdate++;
    if (computed.patch.publicationStatus) stats[computed.patch.publicationStatus] = (stats[computed.patch.publicationStatus] || 0) + 1;
    if (computed.patch.claimStatus) stats[computed.patch.claimStatus] = (stats[computed.patch.claimStatus] || 0) + 1;
    if (computed.patch.credentialStatus) stats[computed.patch.credentialStatus] = (stats[computed.patch.credentialStatus] || 0) + 1;

    pendingWrites.push({
      ref: docSnap.ref,
      id: docSnap.id,
      updateTime: docSnap.updateTime || null,
      previousUpdatedAt: data.updatedAt || null,
      ...computed,
    });
  }

  const runId = `h3d_${Date.now()}`;
  let concurrentConflicts = 0;
  if (apply && pendingWrites.length > 0) {
    let appliedCount = 0;
    for (const item of pendingWrites) {
      if (appliedCount >= failAfter) {
        throw new Error(`SIMULATED_PARTIAL_FAILURE after ${appliedCount} documents`);
      }
      const wrote = await db.runTransaction(async (tx) => {
        const freshSnap = await tx.get(item.ref);
        if (!freshSnap.exists) return false;
        if (item.updateTime && freshSnap.updateTime && !freshSnap.updateTime.isEqual(item.updateTime)) {
          return false;
        }
        tx.update(item.ref, {
          ...item.patch,
          migrationVersion: MIGRATION_VERSION,
          updatedAt: FieldValue.serverTimestamp(),
        });
        const rbRef = db.collection("migration_runs").doc(runId).collection("rollbacks").doc(item.id);
        tx.set(rbRef, {
          docId: item.id,
          migrationVersion: MIGRATION_VERSION,
          originalPresence: item.originalPresence,
          originalValues: item.originalValues,
          appliedValues: item.appliedValues,
          previousUpdatedAt: item.previousUpdatedAt,
          migratedAt: FieldValue.serverTimestamp(),
        });
        return true;
      });
      if (wrote) {
        appliedCount++;
      } else {
        concurrentConflicts++;
        toUpdate--;
      }
    }

    await db.collection("migration_runs").doc(runId).set({
      runId,
      projectId,
      migrationVersion: MIGRATION_VERSION,
      scanned,
      updated: toUpdate,
      alreadyCompliant,
      stats,
      status: "completed",
      createdAt: FieldValue.serverTimestamp(),
    });
    await db.collection("auditEvents").add({
      action: "V3_COMPAT_MIGRATION_BACKFILL",
      targetCollection: "directory",
      runId,
      migrationVersion: MIGRATION_VERSION,
      scanned,
      updated: toUpdate,
      createdAt: FieldValue.serverTimestamp(),
    });
  }

  console.log(JSON.stringify({
    mode: apply ? "APPLY" : "DRY_RUN",
    runId: apply ? runId : null,
    projectId,
    scanned,
    toUpdate,
    alreadyCompliant,
    concurrentConflicts,
    stats,
  }));
}

if (process.argv[1] && process.argv[1].endsWith("migrate_h3c_v3_compatibility.mjs")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
