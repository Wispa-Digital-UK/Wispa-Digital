"use client";

import { ApplicantDrawer } from "@/components/admin/ats/ApplicantDrawer";
import { DrawerLinks } from "@/components/admin/drawer/DrawerLinks";
import type { ApplicantWorkspaceProps } from "@/types/admin";

/** The board or list with the applicant drawer; links to `?open=<id>` open the drawer in place. */
export function ApplicantWorkspace({ applications, actorId, canDeleteAnyNote, children }: ApplicantWorkspaceProps) {
  return (
    <>
      <DrawerLinks>{children}</DrawerLinks>
      <ApplicantDrawer applications={applications} actorId={actorId} canDeleteAnyNote={canDeleteAnyNote} />
    </>
  );
}
