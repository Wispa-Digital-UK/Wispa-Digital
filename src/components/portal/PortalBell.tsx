import { Bell } from "lucide-react";
import Link from "next/link";
import type { PortalBellProps } from "@/types/portal";

/** The top bar's bell: opens Notifications, with how many are unread. */
export function PortalBell({ unread }: PortalBellProps) {
  const label = unread ? `Notifications, ${unread} unread` : "Notifications";
  return (
    <Link
      href="/portal/notifications"
      aria-label={label}
      title={label}
      className="relative grid size-11 place-items-center rounded-full border border-line bg-card text-ink-500 shadow-soft transition-colors duration-150 hover:border-ink-200 hover:text-ink-950"
    >
      <Bell className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      {unread ? (
        <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-400 px-1 text-[10px] font-bold text-on-accent tabular-nums ring-2 ring-paper" aria-hidden="true">
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}
