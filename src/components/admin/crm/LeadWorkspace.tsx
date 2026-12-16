"use client";

import { LeadDrawer } from "@/components/admin/crm/LeadDrawer";
import { DrawerLinks } from "@/components/admin/drawer/DrawerLinks";
import type { LeadWorkspaceProps } from "@/types/admin";

/** The board or list with the lead drawer; links to `?open=<id>` open the drawer in place. */
export function LeadWorkspace({ children, ...drawer }: LeadWorkspaceProps) {
  return (
    <>
      <DrawerLinks>{children}</DrawerLinks>
      <LeadDrawer {...drawer} />
    </>
  );
}
