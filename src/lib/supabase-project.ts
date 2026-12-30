/*
 * Which Supabase project an address leads to. Null for anything else, so only an address that surely is a project's
 * counts as it.
 */

/** The only extras a database address may carry: others, such as host, would send the connection somewhere else. */
const PLAIN_OPTIONS = ["sslmode", "pgbouncer", "connection_limit"];

/** A database address's project. The pooler has one host for many projects, so there the user name says which. */
export function databaseProject(address: string): string | null {
  if (!URL.canParse(address)) return null;
  const url = new URL(address);
  if (!/^postgres(ql)?:$/.test(url.protocol)) return null;
  if ([...url.searchParams.keys()].some((name) => !PLAIN_OPTIONS.includes(name))) return null;
  if (url.hostname.endsWith(".pooler.supabase.com")) return /^postgres\.([a-z0-9]+)$/.exec(decodeURIComponent(url.username))?.[1] ?? null;
  return /^db\.([a-z0-9]+)\.supabase\.co$/.exec(url.hostname)?.[1] ?? null;
}

/** The project of a SUPABASE_URL. */
export function apiProject(address: string): string | null {
  if (!URL.canParse(address)) return null;
  const url = new URL(address);
  return url.protocol === "https:" ? (/^([a-z0-9]+)\.supabase\.co$/.exec(url.hostname)?.[1] ?? null) : null;
}
