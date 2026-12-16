"use client";

import type { MouseEvent } from "react";
import type { ChildrenProps } from "@/types/common";

/**
 * Wraps a board or list whose links open a drawer with `?open=<id>` on the same page. A plain click on such a
 * link only changes the address (History API), so the drawer opens without a server round trip.
 * Ctrl/⌘-click and middle-click still open the link in a new tab.
 */
export function DrawerLinks({ children }: ChildrenProps) {
  const openInDrawer = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    // Links inside another dialog (a row's View) navigate as usual, so that dialog doesn't stay on top.
    if (!link || link.target === "_blank" || link.closest("dialog")) return;
    const url = new URL(link.href);
    if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.searchParams.get("open")) return;
    event.preventDefault();
    event.stopPropagation();
    window.history.pushState(null, "", `${url.pathname}${url.search}`);
  };

  return <div onClickCapture={openInDrawer}>{children}</div>;
}
