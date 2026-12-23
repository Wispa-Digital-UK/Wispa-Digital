"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { browserTimeZone } from "@/lib/dates";

const subscribe = () => () => {};
const serverZone = () => DEFAULT_TIME_ZONE;
// React asks on every render; the browser's zone is read once.
let zone: string | undefined;
const clientZone = () => (zone ??= browserTimeZone());

/**
 * The viewer's time zone. The server and hydration use the agency's, so the HTML always matches; React then
 * re-renders with the browser's own zone straight away, without a hydration warning.
 */
export function useTimeZone(): string {
  return useSyncExternalStore(subscribe, clientZone, serverZone);
}
