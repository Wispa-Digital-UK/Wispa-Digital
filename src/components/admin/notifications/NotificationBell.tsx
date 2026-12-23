"use client";

import { loadNotificationsAction, markAllNotificationsReadAction, setNotificationReadAction } from "@/app/admin/(shell)/notifications/actions";
import { NotificationDropdown } from "@/components/admin/notifications/NotificationDropdown";
import type { NotificationBellProps } from "@/types/admin";

/** The admin's bell: the signed-in admin's own notifications. */
export function NotificationBell({ unread, compact }: NotificationBellProps) {
  return (
    <NotificationDropdown
      unread={unread}
      compact={compact}
      load={loadNotificationsAction}
      setRead={setNotificationReadAction}
      markAllRead={markAllNotificationsReadAction}
      allHref="/admin/notifications"
      emptyHint="New enquiries, applicants and assignments show up here."
    />
  );
}
