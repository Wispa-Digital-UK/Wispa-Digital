"use client";

import type { MouseEvent } from "react";
import { ApplicantDrawer } from "@/components/admin/ats/ApplicantDrawer";
import type { ApplicantWorkspaceProps } from "@/types/admin";

/**
 * The board or list with the applicant drawer. A plain click on any link to `?open=<id>` on this page
 * (a card, a table row, Manage) only changes the address, so the drawer opens without a server round trip.
 * Ctrl/⌘-click and middle-click still open the link in a new tab.
 */
export function ApplicantWorkspace({ applications, actorId, canDeleteAnyNote, children }: ApplicantWorkspaceProps) {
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

  return (
    <>
      <div onClickCapture={openInDrawer}>{children}</div>
      <ApplicantDrawer applications={applications} actorId={actorId} canDeleteAnyNote={canDeleteAnyNote} />
    </>
  );
}
