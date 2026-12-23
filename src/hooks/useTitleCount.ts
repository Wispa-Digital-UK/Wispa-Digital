"use client";

import { useEffect } from "react";
import { titleWithCount } from "@/lib/title-count";

/**
 * Shows how many notifications are unread in front of the tab's title, "(3) Messages", so news is seen from another
 * tab too. It stays put when a navigation changes the title, and goes when the count is back to nothing.
 */
export function useTitleCount(count: number): void {
  useEffect(() => {
    const apply = () => {
      const next = titleWithCount(document.title, count);
      if (document.title !== next) document.title = next;
    };
    apply();
    const watcher = new MutationObserver(apply);
    watcher.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => {
      watcher.disconnect();
      document.title = titleWithCount(document.title, 0);
    };
  }, [count]);
}
