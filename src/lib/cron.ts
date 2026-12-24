import "server-only";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/** True when a request carries "Authorization: Bearer <CRON_SECRET>", compared in constant time. */
export function cronAuthorised(header: string | null): boolean {
  const secret = env().CRON_SECRET;
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
