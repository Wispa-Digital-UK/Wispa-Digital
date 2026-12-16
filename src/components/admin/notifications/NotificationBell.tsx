"use client";

import { Bell, CheckCheck, RotateCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import {
  loadNotificationsAction,
  markAllNotificationsReadAction,
  setNotificationReadAction,
  unreadNotificationsAction,
} from "@/app/admin/(shell)/notifications/actions";
import { NotificationItem } from "@/components/admin/notifications/NotificationItem";
import { usePopover } from "@/hooks/usePopover";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import type { NotificationBellProps } from "@/types/admin";
import type { AdminNotification } from "@/types/models/system";

/** How often the badge checks for new notifications while the tab is in view. */
const POLL_MS = 60_000;

/**
 * The top bar's bell: an unread badge, kept fresh while the tab is visible, and a dropdown of the newest
 * notifications that loads when it opens. Opening one marks it read and follows its link.
 */
export function NotificationBell({ unread: initialUnread, compact = false }: NotificationBellProps) {
  const router = useRouter();
  const toast = useToast();
  const { open, setOpen, root, button } = usePopover();
  const panelId = useId();
  const [unread, setUnread] = useState(initialUnread);
  const [items, setItems] = useState<AdminNotification[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();

  // A server render with a newer count (after a refresh) wins over the last poll.
  const [seen, setSeen] = useState(initialUnread);
  if (initialUnread !== seen) {
    setSeen(initialUnread);
    setUnread(initialUnread);
  }

  const load = () => {
    setFailed(false);
    loadNotificationsAction().then(
      (feed) => {
        setItems(feed.items);
        setUnread(feed.unread);
      },
      () => setFailed(true),
    );
  };

  useEffect(() => {
    const poll = () => {
      if (document.visibilityState === "visible") unreadNotificationsAction().then(setUnread, () => undefined);
    };
    const timer = window.setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, []);

  const setRead = (notification: AdminNotification, read: boolean) => {
    setItems((current) => current?.map((item) => (item.id === notification.id ? { ...item, read } : item)) ?? null);
    if (notification.read !== read) setUnread((count) => Math.max(0, count + (read ? -1 : 1)));
    startTransition(async () => {
      const result = await setNotificationReadAction(notification.id, read);
      if (!result.ok) toast(result.message, "error");
    });
  };

  const openItem = (notification: AdminNotification) => {
    if (!notification.read) setRead(notification, true);
    setOpen(false);
    if (notification.link) router.push(notification.link);
  };

  const markAll = () => {
    setItems((current) => current?.map((item) => ({ ...item, read: true })) ?? null);
    setUnread(0);
    startTransition(async () => {
      const result = await markAllNotificationsReadAction();
      toast(result.message ?? "Done.", result.ok ? "success" : "error");
    });
  };

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        onClick={() => {
          if (!open) load();
          setOpen(!open);
        }}
        className={cn(
          "relative grid place-items-center rounded-full text-ink-600 transition-colors duration-150 hover:text-ink-950",
          compact ? "size-9 hover:bg-ink-100" : "size-11 border border-line bg-card shadow-soft hover:border-ink-200",
        )}
      >
        <Bell className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        {unread ? (
          <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-linear-to-r from-teal-400 to-cyan-400 px-1 text-[10px] font-bold text-on-accent tabular-nums shadow-[0_0_12px_rgb(45_212_191/0.6)] ring-2 ring-paper">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="fixed inset-x-3 top-16 z-40 animate-fade-in rounded-3xl border border-line bg-card/95 p-2 shadow-lift backdrop-blur-xl sm:absolute sm:inset-x-auto sm:top-[calc(100%+10px)] sm:right-0 sm:w-96"
      >
        <div className="flex items-center justify-between gap-3 px-3 pt-2 pb-2">
          <p className="text-sm font-semibold text-ink-950">
            Notifications {unread ? <span className="font-normal text-ink-500">· {unread} unread</span> : null}
          </p>
          <button
            type="button"
            onClick={markAll}
            disabled={!unread}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-accent-700 transition-colors duration-150 hover:bg-accent-50 disabled:pointer-events-none disabled:opacity-40"
          >
            <CheckCheck className="size-3.5" aria-hidden="true" /> Mark all read
          </button>
        </div>
        <div className="max-h-[min(420px,60vh)] overflow-y-auto overscroll-contain border-t border-line pt-1.5">
          {failed ? (
            <div className="grid justify-items-center gap-3 px-6 py-8 text-center">
              <p className="text-sm text-ink-500">Notifications couldn’t be loaded.</p>
              <button type="button" onClick={load} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink-50 px-3 text-xs font-medium text-ink-800 ring-1 ring-line ring-inset hover:bg-ink-100">
                <RotateCw className="size-3.5" aria-hidden="true" /> Try again
              </button>
            </div>
          ) : items === null ? (
            <div className="grid gap-2 p-2" aria-busy="true" aria-label="Loading notifications">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-2xl bg-ink-950/[0.04]" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="grid justify-items-center gap-2 px-6 py-10 text-center">
              <span className="grid size-11 place-items-center rounded-full bg-ink-50 text-ink-400 ring-1 ring-line">
                <Bell className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm font-medium text-ink-800">You’re all caught up</p>
              <p className="text-xs text-ink-500">New enquiries, applicants and assignments show up here.</p>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {items.map((item) => (
                <NotificationItem key={item.id} notification={item} onOpen={openItem} onToggleRead={(n) => setRead(n, !n.read)} />
              ))}
            </ul>
          )}
        </div>
        <Link
          href="/admin/notifications"
          onClick={() => setOpen(false)}
          className="mt-1.5 flex h-10 items-center justify-center rounded-2xl border-t border-line text-[13px] font-medium text-accent-700 transition-colors duration-150 hover:bg-accent-50"
        >
          View all notifications
        </Link>
      </div>
    </div>
  );
}
