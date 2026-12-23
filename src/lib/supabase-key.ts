/*
 * Safe-to-log facts about the Supabase settings a server runs with, so a set-up mistake shows in its logs without
 * the key ever being written down. Storage needs the project's secret (or legacy service_role) key: with any other
 * key, or another project's address, private buckets look missing (404) or the key is refused (401/403).
 */

/** The kind of key this is, never the key: "sb_secret", "sb_publishable", "jwt:<role>" for a legacy key, or "unknown". */
export function supabaseKeyKind(key: string): string {
  if (key.startsWith("sb_secret_")) return "sb_secret";
  if (key.startsWith("sb_publishable_")) return "sb_publishable";
  const payload = key.split(".")[1];
  if (!key.startsWith("eyJ") || !payload) return "unknown";
  try {
    const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const role = claims && typeof claims === "object" && "role" in claims ? claims.role : null;
    return `jwt:${typeof role === "string" ? role : "no role"}`;
  } catch {
    return "jwt:unreadable";
  }
}

/** The project ref in a Supabase address (https://<ref>.supabase.co). Not a secret: every public file URL shows it. */
export function supabaseProject(url: string): string {
  try {
    return new URL(url).hostname.split(".")[0] ?? "unknown";
  } catch {
    return "unknown";
  }
}
