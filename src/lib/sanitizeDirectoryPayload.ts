export const SENSITIVE_PROVIDER_KEYS = [
  "accountNumber",
  "accountName",
  "bankName",
  "ifscCode",
  "bankAccountNumber",
  "bankAccountName",
  "bankIfscCode",
  "dob",
  "maritalStatus",
] as const;

/**
 * Strips banking and personal identity fields before any write to the public `directory` collection.
 */
export function stripSensitiveDirectoryFields<T extends Record<string, any>>(data: T): Record<string, any> {
  const cleaned: Record<string, any> = { ...data };
  for (const key of SENSITIVE_PROVIDER_KEYS) {
    delete cleaned[key];
  }
  return cleaned;
}

/**
 * Saves sensitive banking & personal fields to the authenticated private-profile API
 * (`provider_private_profiles/{providerId}`) instead of `directory`.
 */
export async function savePrivateProfileFields(
  providerId: string,
  data: Record<string, any>,
  idToken: string
): Promise<boolean> {
  const hasAny = SENSITIVE_PROVIDER_KEYS.some((k) => data[k] !== undefined && String(data[k]).trim() !== "");
  if (!hasAny || !providerId || !idToken) return false;

  const res = await fetch("/api/v3/provider/private-profile", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      providerId,
      accountName: data.accountName || data.bankAccountName || "",
      bankName: data.bankName || "",
      accountNumber: data.accountNumber || data.bankAccountNumber || "",
      ifscCode: data.ifscCode || data.bankIfscCode || "",
      dob: data.dob || "",
      maritalStatus: data.maritalStatus || "",
    }),
  });
  return res.ok;
}
