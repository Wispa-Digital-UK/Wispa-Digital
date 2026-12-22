"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SideDrawer } from "@/components/admin/drawer/SideDrawer";
import { useIsClient } from "@/hooks/useIsClient";
import type { ThreadDrawerProps } from "@/types/admin";

/**
 * A project conversation, open over the Inbox from `&thread=<id>`. The thread itself is rendered on the server;
 * closing slides the panel away first and then drops the parameter, so the list stays where it was.
 */
export function ThreadDrawer({ title, closeHref, children }: ThreadDrawerProps) {
  const router = useRouter();
  const client = useIsClient();
  const [closed, setClosed] = useState(false);

  const close = () => {
    setClosed(true);
    router.replace(closeHref, { scroll: false });
  };

  return (
    <SideDrawer open={client && !closed} onClose={close} title={title} width="lg">
      {children}
    </SideDrawer>
  );
}
