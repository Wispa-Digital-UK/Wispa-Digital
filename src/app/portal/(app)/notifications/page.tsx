import type { Metadata } from "next";
import { MarkAllReadButton } from "@/components/portal/MarkAllReadButton";
import { PortalNotificationItem } from "@/components/portal/PortalNotificationItem";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { requireClientSession } from "@/lib/portal-auth";
import { parsePage } from "@/lib/utils";
import { countUnreadNotifications, listNotifications } from "@/services/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default async function PortalNotificationsPage({ searchParams }: PageProps<"/portal/notifications">) {
  const [actor, query] = await Promise.all([requireClientSession(), searchParams]);
  const page = parsePage(query.page);
  const [notifications, unread] = await Promise.all([listNotifications(actor, { page }), countUnreadNotifications(actor)]);

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Notifications"
        description={unread ? `${unread} unread.` : "You're all caught up."}
        actions={unread ? <MarkAllReadButton /> : null}
      />
      <Card>
        {notifications.items.length ? (
          <ul className="divide-y divide-line">
            {notifications.items.map((notification) => (
              <PortalNotificationItem key={notification.id} notification={notification} />
            ))}
          </ul>
        ) : (
          <EmptyState title="No notifications" description="Work ready for review, milestones and replies from the team will show here." />
        )}
        <Pagination
          page={notifications.page}
          pageSize={notifications.pageSize}
          total={notifications.total}
          hrefFor={(target) => (target > 1 ? `/portal/notifications?page=${target}` : "/portal/notifications")}
        />
      </Card>
    </div>
  );
}
