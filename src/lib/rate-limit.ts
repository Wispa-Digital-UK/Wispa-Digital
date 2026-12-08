import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { env } from "@/lib/env";

/** Best-effort client IP from proxy headers. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Salted hash so raw IPs are never stored. */
export function hashIp(ip: string): string {
  const salt = env().IP_HASH_SALT ?? env().BETTER_AUTH_SECRET;
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

const buckets = new Map<string, number[]>();

/**
 * In-memory sliding window, per server instance. Good enough to slow down
 * password guessing on the login form; public forms use DB counts instead.
 */
export function takeToken(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) buckets.clear();
  return true;
}
