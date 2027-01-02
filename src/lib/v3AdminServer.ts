import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { initializeApp, getApps, cert, applicationDefault, App } from "firebase-admin/app";
import { getAuth, Auth } from "firebase-admin/auth";
import { getFirestore, Firestore, FieldValue } from "firebase-admin/firestore";
import { getVercelOidcTokenSync } from "@vercel/oidc";
import { V3AdminRole, isDashboardRole } from "./v3AdminRoles";

const ADMIN_APP_NAME = "dehapa-v3-admin";

let wifTempDir: string | null = null;
let wifCleanupRegistered = false;

function cleanupWifCredentialsDir(): void {
  if (!wifTempDir) return;
  const dirToClean = wifTempDir;
  wifTempDir = null;
  try {
    const tokenFile = path.join(dirToClean, "oidc.txt");
    if (fs.existsSync(tokenFile)) {
      fs.writeFileSync(tokenFile, "", { encoding: "utf8", mode: 0o600 });
    }
    fs.rmSync(dirToClean, { recursive: true, force: true });
  } catch {
    // Best-effort ephemeral cleanup on container shutdown
  }
}

function getWifTempDir(): string {
  if (!wifTempDir || !fs.existsSync(wifTempDir)) {
    wifTempDir = fs.mkdtempSync(path.join(os.tmpdir(), "dehapa-wif-"));
    try {
      fs.chmodSync(wifTempDir, 0o700);
    } catch {
      // Windows does not enforce POSIX chmod bits; harmless
    }
  }
  if (!wifCleanupRegistered) {
    wifCleanupRegistered = true;
    process.once("exit", cleanupWifCredentialsDir);
    process.once("SIGTERM", cleanupWifCredentialsDir);
    process.once("SIGINT", cleanupWifCredentialsDir);
  }
  return wifTempDir;
}

function syncWifCredentialsFile(wifProvider: string, runtimeSaEmail: string, projectId: string): string {
  let oidcToken = "";
  try {
    oidcToken = (getVercelOidcTokenSync() || "").trim();
  } catch {
    oidcToken = (process.env.VERCEL_OIDC_TOKEN || "").trim();
  }
  if (!oidcToken) {
    throw new Error(
      `[V3 WIF GUARD] Missing VERCEL_OIDC_TOKEN for keyless authentication on '${projectId}'.`
    );
  }
  const tmpDir = getWifTempDir();
  const tokenFilePath = path.join(tmpDir, "oidc.txt");
  const credFilePath = path.join(tmpDir, "wif.json");

  fs.writeFileSync(tokenFilePath, oidcToken, { encoding: "utf8", mode: 0o600 });

  const audience = wifProvider.startsWith("//iam.googleapis.com/")
    ? wifProvider
    : `//iam.googleapis.com/${wifProvider.replace(/^\/+/, "")}`;

  const externalAccountConfig = {
    type: "external_account",
    audience,
    subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
    token_url: "https://sts.googleapis.com/v1/token",
    service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${runtimeSaEmail}:generateAccessToken`,
    credential_source: {
      file: tokenFilePath,
      format: {
        type: "text",
      },
    },
  };

  fs.writeFileSync(credFilePath, JSON.stringify(externalAccountConfig), {
    encoding: "utf8",
    mode: 0o600,
  });
  process.env.GOOGLE_APPLICATION_CREDENTIALS = credFilePath;
  return credFilePath;
}

function getValidatedAdminApp(): App {
  const existing = getApps().find((a) => a.name === ADMIN_APP_NAME);
  const wifProvider = (process.env.GCP_WIF_PROVIDER || "").trim();
  const runtimeSaEmail = (process.env.GCP_RUNTIME_SA_EMAIL || "").trim();

  if (existing) {
    if (wifProvider && runtimeSaEmail) {
      const projectId = (process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "").trim();
      syncWifCredentialsFile(wifProvider, runtimeSaEmail, projectId);
    }
    return existing;
  }

  const runtimeEnv = (
    process.env.DEHAPA_RUNTIME_ENV ||
    process.env.NEXT_PUBLIC_DEHAPA_ENV ||
    ""
  )
    .trim()
    .toLowerCase();

  if (runtimeEnv !== "staging" && runtimeEnv !== "production") {
    throw new Error(
      "[V3 ENV GUARD] Missing or invalid DEHAPA_RUNTIME_ENV / NEXT_PUBLIC_DEHAPA_ENV. Must be 'staging' or 'production'."
    );
  }

  const adminProjectId = (process.env.FIREBASE_ADMIN_PROJECT_ID || "").trim();
  const publicProjectId = (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "").trim();
  const projectId = adminProjectId || publicProjectId;

  if (adminProjectId && publicProjectId && adminProjectId !== publicProjectId) {
    throw new Error(
      `[V3 ENV GUARD] Inconsistent Firebase project IDs: FIREBASE_ADMIN_PROJECT_ID='${adminProjectId}' vs NEXT_PUBLIC_FIREBASE_PROJECT_ID='${publicProjectId}'.`
    );
  }

  if (runtimeEnv === "staging") {
    if (projectId !== "sd-dehapa-v3-staging") {
      throw new Error(
        `[V3 STAGING GUARD] Refusing to initialize firebase-admin in staging for project '${projectId || "undefined"}'. Expected 'sd-dehapa-v3-staging'.`
      );
    }
  } else if (runtimeEnv === "production") {
    if (projectId !== "sd-auth-center") {
      throw new Error(
        `[V3 PROD GUARD] Refusing to initialize firebase-admin in production for project '${projectId || "undefined"}'. Expected 'sd-auth-center'.`
      );
    }
  }

  const wifAudience = (process.env.GCP_WIF_AUDIENCE || "https://vercel.com/odishamedical-8478s-projects").trim();

  if (wifProvider && runtimeSaEmail) {
    syncWifCredentialsFile(wifProvider, runtimeSaEmail, projectId);
    // Keep reference to wifAudience for validation diagnostics (never logs tokens)
    void wifAudience;
    return initializeApp({ credential: applicationDefault(), projectId }, ADMIN_APP_NAME);
  }

  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (clientEmail && privateKey) {
    return initializeApp(
      {
        credential: cert({ projectId, clientEmail, privateKey }),
        projectId,
      },
      ADMIN_APP_NAME
    );
  }

  if (process.env.FIRESTORE_EMULATOR_HOST) {
    return initializeApp({ projectId }, ADMIN_APP_NAME);
  }

  throw new Error(
    `[V3 ENV GUARD] Missing keyless WIF config (GCP_WIF_PROVIDER + GCP_RUNTIME_SA_EMAIL) or service credentials for '${projectId}'.`
  );
}

export function getAdminAuth(): Auth {
  return getAuth(getValidatedAdminApp());
}

export function getAdminDb(): Firestore {
  return getFirestore(getValidatedAdminApp());
}

export async function verifySignedInUser(req: NextRequest): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
}> {
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    throw new AdminAuthError(401, "Missing Bearer Firebase ID token.");
  }
  const idToken = match[1].trim();
  const adminAuth = getAdminAuth();
  try {
    const decoded = await adminAuth.verifyIdToken(idToken, true);
    return {
      uid: decoded.uid,
      email: decoded.email || "",
      emailVerified: Boolean(decoded.email_verified),
    };
  } catch {
    throw new AdminAuthError(401, "Invalid, expired, or revoked Firebase ID token.");
  }
}

export interface VerifiedAdminContext {
  uid: string;
  email: string;
  role: V3AdminRole;
  assignedDistricts: string[];
  assignedHospitalIds: string[];
  assignedTeam?: string;
  projectId: string;
}

export class AdminAuthError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function verifyAdminRequest(
  req: NextRequest,
  allowedRoles?: V3AdminRole[]
): Promise<VerifiedAdminContext> {
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    throw new AdminAuthError(401, "Missing Bearer Firebase ID token.");
  }

  const idToken = match[1].trim();
  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();

  let decoded: any;
  try {
    // checkRevoked = true ensures revoked refresh/ID tokens fail immediately
    decoded = await adminAuth.verifyIdToken(idToken, true);
  } catch {
    throw new AdminAuthError(401, "Invalid, expired, or revoked Firebase ID token.");
  }

  const uid: string = decoded.uid;
  const email: string = decoded.email || "";

  // Always verify live admin_users record in Firestore so revocations take effect instantly
  const adminDoc = await adminDb.collection("admin_users").doc(uid).get();
  if (!adminDoc.exists) {
    throw new AdminAuthError(403, "Forbidden: Account does not have active DEHAPA V3 Admin privileges.");
  }

  const data = adminDoc.data() || {};
  const role: string | undefined = typeof data.role === "string" ? data.role : undefined;
  const assignedDistricts: string[] = Array.isArray(data.assignedDistricts)
    ? data.assignedDistricts
    : [];
  const assignedHospitalIds: string[] = Array.isArray(data.assignedHospitalIds)
    ? data.assignedHospitalIds
    : [];

  if (!isDashboardRole(role)) {
    throw new AdminAuthError(403, "Forbidden: Account does not have DEHAPA V3 Admin privileges.");
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    throw new AdminAuthError(403, `Forbidden: Role '${role}' is not authorized for this action.`);
  }

  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";

  const assignedTeam: string | undefined =
    typeof data.assignedTeam === "string" && data.assignedTeam.trim()
      ? data.assignedTeam.trim()
      : undefined;

  return {
    uid,
    email,
    role,
    assignedDistricts,
    assignedHospitalIds,
    assignedTeam,
    projectId,
  };
}

export async function writeAuditEvent(params: {
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}) {
  const adminDb = getAdminDb();
  await adminDb.collection("auditEvents").add({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    reason: params.reason || "",
    metadata: params.metadata || {},
    createdAt: FieldValue.serverTimestamp(),
  });
}

/**
 * Fail-closed server-side guard: synthetic data seeding is ONLY permitted
 * when all runtime & project checks explicitly confirm the isolated staging project.
 */
export function isSyntheticSeedingAllowed(projectId: string): boolean {
  const runtimeEnv = (process.env.DEHAPA_RUNTIME_ENV || "").trim().toLowerCase();
  const publicEnv = (process.env.NEXT_PUBLIC_DEHAPA_ENV || "").trim().toLowerCase();
  const vercelEnv = (process.env.VERCEL_ENV || "").trim().toLowerCase();
  return (
    projectId === "sd-dehapa-v3-staging" &&
    runtimeEnv === "staging" &&
    publicEnv === "staging" &&
    vercelEnv !== "production"
  );
}
