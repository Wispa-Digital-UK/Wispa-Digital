"use client";

import { useEffect } from "react";
import type { ThreadReadBeaconProps } from "@/types/portal";

/**
 * Marks a conversation read once it has opened in the browser, so a link prefetch never counts as reading it.
 * The portal and the admin each pass their own action.
 */
export function ThreadReadBeacon({ threadId, action }: ThreadReadBeaconProps) {
  useEffect(() => {
    action(threadId).catch(() => {});
  }, [threadId, action]);
  return null;
}
