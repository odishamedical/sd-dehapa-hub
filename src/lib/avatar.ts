/**
 * Returns a real photo URL if present, or null when the image is missing
 * or is a generic stock placeholder (so components can render dark initials).
 */
export function getRealPhotoUrl(raw?: string | null): string | null {
  const url = (raw || "").trim();
  if (!url) return null;
  if (url === "/images/doctor.png" || url.includes("images.unsplash.com")) {
    return null;
  }
  return url;
}

/**
 * Extracts crisp 2-letter initials from a person/provider name,
 * stripping common prefixes like Dr., Prof., Mr., Mrs., Ms., Shri.
 */
export function getInitials(name?: string | null): string {
  const cleaned = (name || "")
    .replace(/^(prof\.?|dr\.?|mr\.?|mrs\.?|ms\.?|shri)\s+/gi, "")
    .replace(/\(dr\.?\)\s*/gi, "")
    .replace(/^(prof\.?|dr\.?)\s+/gi, "")
    .trim();
  const parts = cleaned.split(/[\s.]+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
