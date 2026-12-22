"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useToast } from "@/hooks/useToast";
import type { LiveNotice, LivePulse } from "@/types/services";

/** How often an open page asks whether anything new has arrived, while its tab is in view. */
const PULSE_MS = 15_000;

/** Someone is typing or has a dialog open: a refresh now could move things under them, so it waits. */
const busyHere = () => {
  const active = document.activeElement;
  const typing = active instanceof HTMLElement && (active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName));
  return typing || document.querySelector("dialog[open], [role='dialog'], [role='alertdialog']") !== null;
};

const newest = (notices: LiveNotice[]) => Math.max(0, ...notices.map((notice) => Date.parse(notice.createdAt) || 0));

/** Already looking at it (the notification's own page): the refresh shows it, a toast would only repeat it. */
const showingNow = (link: string | null) => link !== null && `${window.location.pathname}${window.location.search}` === link;

/**
 * Keeps an open page up to date without a reload: asks `pulse` every 15 seconds while the tab is in view (and when it
 * comes back into view), pops up a toast for each notification that arrived since the last answer (a new message,
 * a booking…), and refreshes the page when anything changed, so messages, notifications and badges show up by
 * themselves. Notifications already there when the page opened aren't announced. A refresh waits while someone is
 * typing or has a dialog open.
 */
export function useLiveRefresh(pulse: () => Promise<LivePulse>): void {
  const router = useRouter();
  const toast = useToast();
  useEffect(() => {
    let last: string | null = null;
    let seen = 0;
    let due = false;
    let asking = false;
    const check = async () => {
      if (document.visibilityState !== "visible" || asking) return;
      asking = true;
      try {
        const answer = await pulse();
        if (last !== null) {
          if (answer.version !== last) due = true;
          const fresh = answer.unread.filter((notice) => Date.parse(notice.createdAt) > seen && !showingNow(notice.link));
          for (const notice of fresh.reverse()) toast(notice.message || notice.title, "message", { title: notice.message ? notice.title : undefined, href: notice.link ?? undefined });
        }
        seen = Math.max(seen, newest(answer.unread));
        last = answer.version;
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
  }, [pulse, router, toast]);
}
