"use client";

import { useCallback, useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY } from "@/config/admin-nav";
import type { AdminTheme } from "@/types/admin";

const EVENT = "wispa:theme";
const root = () => document.documentElement;

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

const current = (): AdminTheme => (root().dataset.theme === "dark" ? "dark" : "light");

/** The admin colour theme, kept on <html> (the theme variables read it) and in localStorage. */
export function useAdminTheme(): [theme: AdminTheme, toggle: () => void] {
  const theme = useSyncExternalStore(subscribe, current, () => "light" as const);

  const toggle = useCallback(() => {
    const next: AdminTheme = current() === "dark" ? "light" : "dark";
    if (next === "dark") root().dataset.theme = "dark";
    else delete root().dataset.theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private mode: the choice lasts for this page only.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [theme, toggle];
}
