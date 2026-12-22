"use client";

import { CheckCheck } from "lucide-react";
import { markPortalNotificationsReadAction } from "@/app/portal/(app)/notifications/actions";
import { Button } from "@/components/ui/Button";
import { useRowAction } from "@/hooks/useRowAction";

/** Marks every notification read. */
export function MarkAllReadButton() {
  const { run, pending } = useRowAction(() => markPortalNotificationsReadAction(null));
  return (
    <Button variant="secondary" onClick={run} disabled={pending}>
      <CheckCheck aria-hidden="true" /> Mark all as read
    </Button>
  );
}
