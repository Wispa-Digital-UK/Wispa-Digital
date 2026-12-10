"use client";

import { useCallback, useSyncExternalStore } from "react";
import { SIDEBAR_STORAGE_KEY } from "@/config/admin-nav";

const EVENT = "wispa:sidebar";
const root = () => document.documentElement;

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

const isCollapsed = () => root().dataset.sidebar === "collapsed";

/** The desktop sidebar's collapsed state, kept on <html> (styles read it) and in localStorage. */
export function useSidebarCollapsed(): [collapsed: boolean, toggle: () => void] {
  const collapsed = useSyncExternalStore(subscribe, isCollapsed, () => false);

  const toggle = useCallback(() => {
    const next = !isCollapsed();
    if (next) root().dataset.sidebar = "collapsed";
    else delete root().dataset.sidebar;
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "collapsed" : "open");
    } catch {
      // Private mode: the choice lasts for this page only.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [collapsed, toggle];
}
