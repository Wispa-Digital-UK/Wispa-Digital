"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTitleCount } from "@/hooks/useTitleCount";
import { useToast } from "@/hooks/useToast";
import { isStaleActionError, reloadOnce } from "@/lib/stale-reload";
import type { LiveNotice, LivePulse } from "@/types/services";

/** How often an open page asks whether anything new has arrived while its tab is in view, and while it is in the background. */
const PULSE_MS = 15_000;
const HIDDEN_PULSE_MS = 60_000;

/** Someone is typing or has a dialog open: a refresh now could move things under them, so it waits. */
const busyHere = () => {
  const active = document.activeElement;
  const typing = active instanceof HTMLElement && (active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName));
  return typing || document.querySelector("dialog[open], [role='dialog'], [role='alertdialog']") !== null;
};

const newest = (notices: LiveNotice[]) => Math.max(0, ...notices.map((notice) => Date.parse(notice.createdAt) || 0));

/** The notification's own page is the one open. */
const showingNow = (link: string | null) => link !== null && `${window.location.pathname}${window.location.search}` === link;

/**
 * Keeps an open page up to date without a reload. It asks `pulse` every 15 seconds while the tab is in view (each
 * minute in the background, and at once when the tab comes back), and:
 * - pops up a toast for each notification that arrived since it last looked, once the tab is in view, so nothing
 *   is announced to an empty room. On the notification's own page the refresh shows it instead, unless the person is
 *   typing there, when it is announced too;
 * - refreshes the page when anything changed, so messages, notifications and badges show up by themselves. A refresh
 *   waits while someone is typing or has a dialog open, and happens as soon as they leave the field;
 * - puts the unread count in the tab's title, "(2) Messages", so news shows from another tab as well;
 * - reloads the page, once nobody is typing, when a new version of the site went live while it was open (its old
 *   Server Actions are gone, so without that it would quietly stop updating). If it already reloaded in the last
 *   minute it asks the person to reload instead, once.
 * Notifications already there when the page opened aren't announced.
 */
export function useLiveRefresh(pulse: () => Promise<LivePulse>): void {
  const router = useRouter();
  const toast = useToast();
  const [count, setCount] = useState(0);
  useTitleCount(count);

  useEffect(() => {
    let last: string | null = null;
    let seen = 0;
    let due = false;
    let stale = false;
    let warned = false;
    let asking = false;
    let askedAt = 0;

    const settle = () => {
      if (document.visibilityState !== "visible" || busyHere()) return;
      if (stale && !warned) {
        if (reloadOnce()) return;
        // It reloaded a moment ago and is still out of date: say so once, and never reload by itself again.
        toast("The site was just updated. Reload the page to keep it up to date.", "info");
        warned = true;
      }
      stale = false;
      if (due) {
        due = false;
        router.refresh();
      }
    };

    const announce = (notices: LiveNotice[]) => {
      const typing = busyHere();
      const fresh = notices.filter((notice) => Date.parse(notice.createdAt) > seen && (typing || !showingNow(notice.link)));
      for (const notice of fresh.reverse()) {
        const here = showingNow(notice.link);
        toast(notice.message || notice.title, "message", { title: notice.message ? notice.title : undefined, href: here ? undefined : (notice.link ?? undefined) });
      }
    };

    const check = async () => {
      const visible = document.visibilityState === "visible";
      if (asking || (!visible && Date.now() - askedAt < HIDDEN_PULSE_MS)) return;
      asking = true;
      askedAt = Date.now();
      try {
        const answer = await pulse();
        setCount(answer.count);
        if (last !== null && answer.version !== last) due = true;
        // The first answer only marks what was already there. Later ones are announced once the tab is in view;
        // until then `seen` stays put, so what came in meanwhile pops up when the person comes back.
        if (last !== null && visible) announce(answer.unread);
        if (last === null || visible) seen = Math.max(seen, newest(answer.unread));
        last = answer.version;
      } catch (error) {
        // A new version went live: reload when it's safe. Offline or signed out: the next check tries again.
        if (isStaleActionError(error)) stale = true;
      } finally {
        asking = false;
      }
      settle();
    };

    // Leaving a field (sending a reply, closing a dialog) is when a waiting refresh can happen.
    const afterTyping = () => window.setTimeout(settle, 250);

    void check();
    const timer = window.setInterval(check, PULSE_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    document.addEventListener("focusout", afterTyping);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      document.removeEventListener("focusout", afterTyping);
    };
  }, [pulse, router, toast]);
}
