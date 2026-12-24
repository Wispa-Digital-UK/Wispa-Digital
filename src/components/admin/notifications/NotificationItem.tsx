import { Circle, CircleDot } from "lucide-react";
import { adminIcons } from "@/components/admin/admin-icons";
import { cn } from "@/lib/utils";
import type { NotificationItemProps } from "@/types/admin";
import type { AdminIcon } from "@/types/config";
import type { NotificationType } from "@/types/models/system";
import { LocalTime } from "@/components/ui/LocalTime";

const icons: Record<NotificationType, AdminIcon> = {
  enquiry: "enquiries",
  application: "applications",
  lead_assigned: "leads",
  enquiry_assigned: "enquiries",
  follow_up: "leads",
  proposal: "proposals",
  invoice: "invoices",
  deliverable: "deliverables",
  message: "messages",
  task: "tasks",
  meeting: "meetings",
  interview: "interviews",
  team_request: "users",
  system: "notifications",
};

/** One notification in the bell's list: opening it marks it read; the dot toggles read and unread. */
export function NotificationItem({ notification, onOpen, onToggleRead }: NotificationItemProps) {
  const Icon = adminIcons[icons[notification.type]];
  return (
    <li className="group relative flex items-start gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-150 hover:bg-paper">
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl",
          notification.read ? "bg-ink-50 text-ink-400" : "bg-accent-50 text-accent-700 ring-1 ring-accent-200 ring-inset",
        )}
        aria-hidden="true"
      >
        <Icon className="size-4" strokeWidth={1.75} />
      </span>
      <button type="button" onClick={() => onOpen(notification)} className="min-w-0 flex-1 text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-accent-500">
        <span className={cn("block text-[13px] leading-5", notification.read ? "text-ink-600" : "font-semibold text-ink-950")}>{notification.title}</span>
        {notification.message ? <span className="block truncate text-xs text-ink-500">{notification.message}</span> : null}
        <span className="mt-0.5 block text-[11px] text-ink-400"><LocalTime value={notification.createdAt} format="relative" /></span>
      </button>
      <button
        type="button"
        onClick={() => onToggleRead(notification)}
        aria-label={notification.read ? `Mark “${notification.title}” as unread` : `Mark “${notification.title}” as read`}
        title={notification.read ? "Mark as unread" : "Mark as read"}
        className="relative z-10 grid size-7 shrink-0 place-items-center rounded-lg text-ink-400 opacity-70 transition-[opacity,color,background-color] duration-150 group-hover:opacity-100 hover:bg-ink-100 hover:text-ink-900 focus-visible:opacity-100"
      >
        {notification.read ? <Circle className="size-3" aria-hidden="true" /> : <CircleDot className="size-3.5 text-teal-500" aria-hidden="true" />}
      </button>
    </li>
  );
}
