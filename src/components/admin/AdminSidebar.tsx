import { ExternalLink } from "lucide-react";
import { AdminMobileNav } from "@/components/admin/AdminMobileNav";
import { AdminNavLinks } from "@/components/admin/AdminNavLinks";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import { adminNav, type AdminNavGroup } from "@/config/admin-nav";
import { can } from "@/lib/permissions";
import { requireAdmin } from "@/lib/session";
import type { AdminActor } from "@/types/auth";

function navFor(actor: AdminActor): AdminNavGroup[] {
  return adminNav.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.permission || can(actor.role, item.permission)),
  }));
}

/** Desktop sidebar contents. Reads the session, so render inside <Suspense>. */
export async function AdminSidebarContent() {
  const actor = await requireAdmin();
  return (
    <>
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        <AdminNavLinks groups={navFor(actor)} />
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="mt-6 flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-ink-300 hover:bg-white/5 hover:text-white"
        >
          <ExternalLink className="size-4 text-ink-400" aria-hidden="true" />
          View website
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
      <div className="px-3 pb-4">
        <AdminUserMenu actor={actor} />
      </div>
    </>
  );
}

/** Mobile menu button. Reads the session, so render inside <Suspense>. */
export async function AdminMobileMenu() {
  const actor = await requireAdmin();
  return <AdminMobileNav groups={navFor(actor)} />;
}
