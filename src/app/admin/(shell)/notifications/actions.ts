"use server";

import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { clearReadNotifications, countUnreadNotifications, getNotificationFeed, setNotificationsRead } from "@/services/notifications";
import type { ActionResult } from "@/types/actions";
import type { NotificationFeed } from "@/types/services";

// Notifications belong to the signed-in admin; every query is limited to their own.

/** The bell's dropdown, read when it opens. */
export async function loadNotificationsAction(): Promise<NotificationFeed> {
  const actor = await requireAdmin();
  return getNotificationFeed(actor);
}

/** The bell's badge, polled while the tab is visible. */
export async function unreadNotificationsAction(): Promise<number> {
  const actor = await requireAdmin();
  return countUnreadNotifications(actor);
}

/** Marks one notification read or unread. */
export async function setNotificationReadAction(id: string, read: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setNotificationsRead(actor, parseId(id), read === true);
    return { ok: true };
  });
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setNotificationsRead(actor, null, true);
    return { ok: true, message: "All caught up." };
  });
}

export async function clearReadNotificationsAction(): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const count = await clearReadNotifications(actor);
    return { ok: true, message: count ? `Cleared ${count} read notification${count === 1 ? "" : "s"}.` : "Nothing to clear." };
  });
}
