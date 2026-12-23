import { unstable_isUnrecognizedActionError } from "next/navigation";

const RELOADED_AT = "wispa:stale-reload";

/**
 * Whether an error only means the page was left open while a new version went live: its Server Actions are gone from
 * the server, so nothing the page asks for will work again until it reloads.
 */
export function isStaleActionError(error: unknown): boolean {
  return (error instanceof Error && error.name === "UnrecognizedActionError") || unstable_isUnrecognizedActionError(error);
}

/**
 * Reloads the page to pick up the new version, at most once a minute so it can never loop. Returns false (and does
 * nothing) when it already reloaded in the last minute.
 */
export function reloadOnce(): boolean {
  const last = Number(window.sessionStorage.getItem(RELOADED_AT) ?? 0);
  if (Date.now() - last < 60_000) return false;
  window.sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  window.location.reload();
  return true;
}
