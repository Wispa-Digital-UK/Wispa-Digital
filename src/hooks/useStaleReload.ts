"use client";

import { useEffect } from "react";
import { isStaleActionError, reloadOnce } from "@/lib/stale-reload";

/**
 * Whether an error only means the page was left open while a new version went live (its Server Actions are gone
 * from the server). Then it reloads the page once, by itself; a second such error within a minute is shown instead,
 * so it never loops.
 */
export function useStaleReload(error: Error): boolean {
  const stale = isStaleActionError(error);
  useEffect(() => {
    if (stale) reloadOnce();
  }, [stale]);
  return stale;
}
