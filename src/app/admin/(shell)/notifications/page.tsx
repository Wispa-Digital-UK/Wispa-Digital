import { Circle, CircleDot } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { ActionButton } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { requireAdmin } from "@/lib/session";
import { listHref } from "@/lib/url";
import { cn, firstParam, parsePage } from "@/lib/utils";
import { listNotifications } from "@/services/notifications";
import { clearReadNotificationsAction, markAllNotificationsReadAction, setNotificationReadAction } from "./actions";
import { LocalTime } from "@/components/ui/LocalTime";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: PageProps<"/admin/notifications">) {
  const actor = await requireAdmin();
  const params = await searchParams;
  const unread = firstParam(params.show) === "unread";
  const page = parsePage(params.page);
  const result = await listNotifications(actor, { page, unread });
  const href = (show?: string, p?: number) => listHref("/admin/notifications", { show, page: p });

  return (
    <>
      <AdminPageHeader
        title="Notifications"
        description="New enquiries, applicants and things assigned to you. Only you see your notifications."
        actions={
          <>
            <ActionButton action={markAllNotificationsReadAction} size="md">
              Mark all read
            </ActionButton>
            <ActionButton
              action={clearReadNotificationsAction}
              size="md"
              variant="ghost"
              confirm={{ title: "Clear read notifications?", body: "Notifications you have read will be removed. Unread ones stay.", confirmLabel: "Clear" }}
            >
              Clear read
            </ActionButton>
          </>
        }
      />
      <Card className="overflow-hidden">
        <FilterTabs
          label="Show notifications"
          tabs={[
            { label: "All", href: href(), active: !unread },
            { label: "Unread", href: href("unread"), active: unread },
          ]}
        />
        {result.items.length === 0 ? (
          <EmptyState
            title={unread ? "No unread notifications" : "No notifications yet"}
            description="When a lead or enquiry is assigned to you, or a new enquiry or application arrives, it shows up here."
          />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {result.items.map((item) => (
                <li key={item.id} className={cn("flex items-start gap-4 px-5 py-4", !item.read && "bg-accent-50/40")}>
                  <span className="mt-1.5" aria-hidden="true">
                    {item.read ? <Circle className="size-3 text-ink-300" /> : <CircleDot className="size-3.5 text-teal-500" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    {item.link ? (
                      <Link href={item.link} className={cn("text-sm hover:underline", item.read ? "text-ink-700" : "font-semibold text-ink-950")}>
                        {item.title}
                      </Link>
                    ) : (
                      <p className={cn("text-sm", item.read ? "text-ink-700" : "font-semibold text-ink-950")}>{item.title}</p>
                    )}
                    {item.message ? <p className="mt-0.5 text-[13px] text-ink-500">{item.message}</p> : null}
                    <p className="mt-1 text-xs text-ink-400 tabular-nums"><LocalTime value={item.createdAt} /></p>
                  </div>
                  <ActionButton action={setNotificationReadAction.bind(null, item.id, !item.read)} variant="ghost" size="sm">
                    {item.read ? "Mark unread" : "Mark read"}
                  </ActionButton>
                </li>
              ))}
            </ul>
            <Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href(unread ? "unread" : undefined, p)} />
          </>
        )}
      </Card>
    </>
  );
}
