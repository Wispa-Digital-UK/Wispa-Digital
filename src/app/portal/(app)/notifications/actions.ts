"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { runAction } from "@/lib/actions";
import { requireClientSession } from "@/lib/portal-auth";
import { parseId } from "@/lib/validations/actions";
import { getLivePulse, openNotification, setNotificationsRead } from "@/services/notifications";
import type { ActionResult } from "@/types/actions";
import type { LivePulse } from "@/types/services";

/** A plain portal path: no other site, no `..`, no query. */
const PORTAL_PATH = /^\/portal(\/[\w-]+)*$/;

/**
 * What's new for this login, asked by the portal every few seconds so open pages refresh by themselves and new
 * notifications pop up. Every message the team sends a client comes with a notification, so those are enough here.
 */
export async function portalPulseAction(): Promise<LivePulse> {
  const actor = await requireClientSession();
  return getLivePulse(actor, false);
}

/** Marks a notification read and goes where it points. Only portal paths are followed. */
export async function openPortalNotificationAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    const link = await openNotification(actor, parseId(id));
    if (link === null) return { ok: false, message: "That notification no longer exists." };
    redirect(PORTAL_PATH.test(link) ? link : "/portal/notifications");
  });
}

/** One notification, or all of them with no id, marked read. Only ever the signed-in person's own. */
export async function markPortalNotificationsReadAction(id: string | null): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    await setNotificationsRead(actor, id === null ? null : parseId(id), true);
    refresh();
    return { ok: true, message: id === null ? "All caught up." : "" };
  });
}
