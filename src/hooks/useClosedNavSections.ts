"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { NAV_SECTIONS_STORAGE_KEY } from "@/config/admin-nav";

const EVENT = "wispa:nav-sections";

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
    return localStorage.getItem(NAV_SECTIONS_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((label): label is string => typeof label === "string") : [];
  } catch {
    return [];
  }
}

/** The nav sections folded shut, by label, remembered in localStorage. Every section is open on the server. */
export function useClosedNavSections(): [closed: string[], toggle: (label: string) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  const closed = useMemo(() => parse(raw), [raw]);

  const toggle = useCallback((label: string) => {
    const current = parse(read());
    const next = current.includes(label) ? current.filter((item) => item !== label) : [...current, label];
    try {
      localStorage.setItem(NAV_SECTIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private mode: nothing to remember the choice in.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [closed, toggle];
}
