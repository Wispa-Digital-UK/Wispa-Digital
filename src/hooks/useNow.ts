"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let now = 0;
let timer: number | undefined;

function tick() {
  now = Date.now();
  listeners.forEach((listener) => listener());
}

/** One shared timer for every clock on the page, aligned to the start of each minute. */
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    tick();
    const start = () => {
      tick();
      timer = window.setInterval(tick, 60_000);
    };
    timer = window.setTimeout(start, 60_000 - (Date.now() % 60_000));
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.clearTimeout(timer);
      window.clearInterval(timer);
    }
  };
}

/** The current time in ms, updated every minute; null on the server and during hydration. */
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => now || null,
    () => null,
  );
}
