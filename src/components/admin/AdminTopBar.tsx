import { ArrowUpRight } from "lucide-react";
import { AdminQuickSearch } from "@/components/admin/AdminQuickSearch";
import { AdminProfileMenu } from "@/components/admin/shell/AdminProfileMenu";
import { LiveClock } from "@/components/admin/shell/LiveClock";
import { ThemeToggle } from "@/components/admin/shell/ThemeToggle";
import { adminNavFor } from "@/lib/admin-nav";
import { can } from "@/lib/permissions";
import { requireAdmin } from "@/lib/session";
import type { QuickSearchItem } from "@/types/admin";

const CREATE: QuickSearchItem[] = [
  { label: "New blog post", href: "/admin/blog/new", group: "Create", icon: "create", permission: "content:write" },
  { label: "New case study", href: "/admin/work/new", group: "Create", icon: "create", permission: "content:write" },
  { label: "New service", href: "/admin/services/new", group: "Create", icon: "create", permission: "content:write" },
  { label: "New job opening", href: "/admin/careers/new", group: "Create", icon: "create", permission: "careers:manage" },
];

/** Desktop top bar: quick search, the time, a link to the site, the theme switch and the account menu. Reads the session, so render inside <Suspense>. */
export async function AdminTopBar() {
  const actor = await requireAdmin();
  const items: QuickSearchItem[] = [
    ...adminNavFor(actor).flatMap((group) => group.items.map(({ label, href, icon }) => ({ label, href, icon, group: group.label }))),
    ...CREATE.filter((item) => !item.permission || can(actor.role, item.permission)).map(({ label, href, icon, group }) => ({ label, href, icon, group })),
  ];

  return (
    <div className="flex items-center gap-3">
      <AdminQuickSearch items={items} />
      <div className="ml-auto flex items-center gap-2">
        <LiveClock className="mr-2 max-xl:hidden" />
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-[13px] font-medium text-ink-700 shadow-soft transition-colors duration-150 hover:border-ink-200 hover:text-ink-950"
        >
          View website <ArrowUpRight className="size-4 text-accent-500" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        <ThemeToggle />
        <AdminProfileMenu name={actor.name} email={actor.email} role={actor.role} />
      </div>
    </div>
  );
}
