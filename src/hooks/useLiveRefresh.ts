"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** How often an open page asks whether anything new has arrived, while its tab is in view. */
const PULSE_MS = 15_000;

/** Someone is typing or has a dialog open: a refresh now could move things under them, so it waits. */
const busyHere = () => {
  const active = document.activeElement;
  const typing = active instanceof HTMLElement && (active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName));
  return typing || document.querySelector("dialog[open], [role='dialog'], [role='alertdialog']") !== null;
};

/**
 * Keeps an open page up to date without a reload: asks `pulse` every 15 seconds while the tab is in view (and when it
 * comes back into view) and refreshes the page when the answer changes, so new messages, notifications and badges
 * show up by themselves. A refresh waits while someone is typing or has a dialog open.
 */
export function useLiveRefresh(pulse: () => Promise<string>): void {
  const router = useRouter();
  useEffect(() => {
    let last: string | null = null;
    let due = false;
    let asking = false;
    const check = async () => {
      if (document.visibilityState !== "visible" || asking) return;
      asking = true;
      try {
        const now = await pulse();
        if (last !== null && now !== last) due = true;
        last = now;
      } catch {
        // Offline, signed out or a new version just went live: the next check tries again.
      } finally {
        asking = false;
      }
      if (due && !busyHere()) {
        due = false;
        router.refresh();
      }
    };
    void check();
    const timer = window.setInterval(check, PULSE_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [pulse, router]);
}
