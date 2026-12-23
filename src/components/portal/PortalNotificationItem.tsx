"use client";

import { Check } from "lucide-react";
import { markPortalNotificationsReadAction, openPortalNotificationAction } from "@/app/portal/(app)/notifications/actions";
import { useRowAction } from "@/hooks/useRowAction";
import { cn } from "@/lib/utils";
import type { PortalNotificationItemProps } from "@/types/portal";
import { LocalTime } from "@/components/ui/LocalTime";

/** One notification: opening it marks it read and goes where it points; the tick marks it read without leaving. */
export function PortalNotificationItem({ notification }: PortalNotificationItemProps) {
  const open = useRowAction(() => openPortalNotificationAction(notification.id));
  const read = useRowAction(() => markPortalNotificationsReadAction(notification.id));

  return (
    <li className="group relative flex items-start gap-3 px-5 py-4 transition-colors duration-150 hover:bg-paper/60">
      <span
        className={cn("mt-1.5 size-2 shrink-0 rounded-full", notification.read ? "bg-ink-200" : "bg-accent-400 shadow-[0_0_8px_rgb(45_212_191/0.6)]")}
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={open.run}
        disabled={open.pending}
        className="min-w-0 flex-1 text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent-500"
      >
        <span className={cn("block text-[14px] leading-5", notification.read ? "text-ink-600" : "font-semibold text-ink-950")}>
          {notification.title}
          {notification.read ? null : <span className="sr-only"> (unread)</span>}
        </span>
        {notification.message ? <span className="mt-0.5 block text-[13px] text-ink-500">{notification.message}</span> : null}
        <span className="mt-1 block text-xs text-ink-400"><LocalTime value={notification.createdAt} format="relative" /></span>
      </button>
      {notification.read ? null : (
        <button
          type="button"
          onClick={read.run}
          disabled={read.pending}
          aria-label={`Mark “${notification.title}” as read`}
          title="Mark as read"
          className="relative z-10 grid size-8 shrink-0 place-items-center rounded-lg text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-900"
        >
          <Check className="size-4" aria-hidden="true" />
        </button>
      )}
    </li>
  );
}
