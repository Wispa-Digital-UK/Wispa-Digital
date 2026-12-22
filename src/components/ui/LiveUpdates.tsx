"use client";

import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import type { LiveUpdatesProps } from "@/types/ui";

/** Mounted once in a shell: keeps whatever page is open up to date as messages and notifications arrive. */
export function LiveUpdates({ pulse }: LiveUpdatesProps) {
  useLiveRefresh(pulse);
  return null;
}
