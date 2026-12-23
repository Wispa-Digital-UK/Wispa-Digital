"use client";

import { loadPortalNotificationsAction, markPortalNotificationsReadAction, setPortalNotificationReadAction } from "@/app/portal/(app)/notifications/actions";
import { NotificationDropdown } from "@/components/admin/notifications/NotificationDropdown";
import { isPortalPath } from "@/lib/portal-links";
import type { PortalBellProps } from "@/types/portal";

/** The portal's bell, the same dropdown as the admin's: this login's own notifications. Only portal links are followed. */
export function PortalBell({ unread }: PortalBellProps) {
  return (
    <NotificationDropdown
      unread={unread}
      load={loadPortalNotificationsAction}
      setRead={setPortalNotificationReadAction}
      markAllRead={() => markPortalNotificationsReadAction(null)}
      canFollow={isPortalPath}
      allHref="/portal/notifications"
      emptyHint="Updates on your projects, messages and meetings show up here."
    />
  );
}
