import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";

/*
 * Ties the way back from Google to the browser that left for it, so nobody can slip another person's Google account in. The
 * cookie holds the same random word as the address, and which account is being reconnected.
 */

export const DRIVE_STATE_COOKIE = "wispa_drive_state";
export const driveStateCookie = (secure: boolean) => ({ httpOnly: true, sameSite: "lax", secure, path: "/api/drive", maxAge: 600 }) as const;

export function newDriveState(accountId: string | null): { state: string; cookie: string } {
  const state = randomBytes(24).toString("base64url");
  return { state, cookie: `${state}.${accountId ?? ""}` };
}

/** Which account was being reconnected (null for a new one), or false when the two don't belong together. */
export function readDriveState(state: string | null, cookie: string | undefined): string | null | false {
  const [kept, accountId] = (cookie ?? "").split(".");
  if (!state || !kept || state.length !== kept.length || !timingSafeEqual(Buffer.from(state), Buffer.from(kept))) return false;
  return accountId || null;
}
