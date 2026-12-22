"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { PINNED_NAV_LIMIT, PINNED_NAV_STORAGE_KEY } from "@/config/admin-nav";

const EVENT = "wispa:nav-pins";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(): string {
  try {
    return localStorage.getItem(PINNED_NAV_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((href): href is string => typeof href === "string").slice(0, PINNED_NAV_LIMIT) : [];
  } catch {
    return [];
  }
}

/**
 * The sidebar links pinned to its top, by href in the order they were pinned, remembered in this browser.
 * Nothing is pinned on the server, so the pinned list appears once the page hydrates. Pinning past the limit drops the oldest.
 */
export function usePinnedNav(): [pinned: string[], toggle: (href: string) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  const pinned = useMemo(() => parse(raw), [raw]);

  const toggle = useCallback((href: string) => {
    const current = parse(read());
    const next = current.includes(href) ? current.filter((item) => item !== href) : [...current, href].slice(-PINNED_NAV_LIMIT);
    try {
      localStorage.setItem(PINNED_NAV_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private mode: nothing to remember the pins in.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [pinned, toggle];
}
