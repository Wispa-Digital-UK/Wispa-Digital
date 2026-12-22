import { ArrowUpRight } from "lucide-react";
import { AdminQuickSearch } from "@/components/admin/AdminQuickSearch";
import { NotificationBell } from "@/components/admin/notifications/NotificationBell";
import { AdminProfileMenu } from "@/components/admin/shell/AdminProfileMenu";
import { LiveClock } from "@/components/admin/shell/LiveClock";
import { QuickAddMenu } from "@/components/admin/shell/QuickAddMenu";
import { ThemeToggle } from "@/components/admin/shell/ThemeToggle";
import { quickAddItems } from "@/config/quick-add";
import { adminNavFor, sectionTabsFor } from "@/lib/admin-nav";
import { can } from "@/lib/permissions";
import { requireAdmin } from "@/lib/session";
import { countUnreadNotifications } from "@/services/notifications";
import type { QuickSearchItem } from "@/types/admin";

/**
 * Desktop top bar: search (sections, their tabs and records), quick add, the time, a link to the site, notifications,
 * the theme switch and the account menu. Reads the session, so render inside <Suspense>.
 */
export async function AdminTopBar() {
  const actor = await requireAdmin();
  const unread = await countUnreadNotifications(actor);
  const create = quickAddItems.filter((item) => can(actor, item.permission));
  const nav = adminNavFor(actor);
  // A tabbed section is one sidebar link; search also finds its other tabs by name.
  const tabs = nav.flatMap((group) =>
    group.items.flatMap((item) => (item.section ? sectionTabsFor(actor, item.section).filter((tab) => tab.href !== item.href) : []).map((tab) => ({ ...tab, group: item.label }))),
  );
  const items: QuickSearchItem[] = [
    ...nav.flatMap((group) => group.items.map(({ label, href, icon }) => ({ label, href, icon, group: group.label }))),
    ...tabs.map(({ label, href, icon, group }) => ({ label, href, icon, group })),
    ...create.filter((item) => !item.soon).map(({ label, href }) => ({ label, href, icon: "create" as const, group: "Create" })),
  ];

  return (
    <div className="flex items-center gap-3">
      <AdminQuickSearch items={items} />
      <div className="ml-auto flex items-center gap-2">
        <LiveClock className="mr-2 max-2xl:hidden" />
        <QuickAddMenu items={create.map(({ label, href, icon, soon }) => ({ label, href, icon, soon }))} />
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-[13px] font-medium text-ink-700 shadow-soft transition-colors duration-150 hover:border-ink-200 hover:text-ink-950 max-xl:hidden"
        >
          View website <ArrowUpRight className="size-4 text-accent-500" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        <NotificationBell unread={unread} />
        <ThemeToggle />
        <AdminProfileMenu name={actor.name} email={actor.email} role={actor.role} />
      </div>
    </div>
  );
}
