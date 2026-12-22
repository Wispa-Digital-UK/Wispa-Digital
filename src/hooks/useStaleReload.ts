"use client";

import { unstable_isUnrecognizedActionError } from "next/navigation";
import { useEffect } from "react";

const RELOADED_AT = "wispa:stale-reload";

/**
 * Whether an error only means the page was left open while a new version went live (its Server Actions are gone
 * from the server). Then it reloads the page once, by itself; a second such error within a minute is shown instead,
 * so it never loops.
 */
export function useStaleReload(error: Error): boolean {
  const stale = error.name === "UnrecognizedActionError" || unstable_isUnrecognizedActionError(error);
  useEffect(() => {
    if (!stale) return;
    const last = Number(window.sessionStorage.getItem(RELOADED_AT) ?? 0);
    if (Date.now() - last < 60_000) return;
    window.sessionStorage.setItem(RELOADED_AT, String(Date.now()));
    window.location.reload();
  }, [stale]);
  return stale;
}
