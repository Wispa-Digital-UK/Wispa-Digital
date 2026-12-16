import { NotificationBell } from "@/components/admin/notifications/NotificationBell";
import { requireAdmin } from "@/lib/session";
import { countUnreadNotifications } from "@/services/notifications";

/** The notification bell in the mobile header. Reads the session, so render inside <Suspense>. */
export async function AdminMobileBell() {
  const actor = await requireAdmin();
  return <NotificationBell unread={await countUnreadNotifications(actor)} compact />;
}
