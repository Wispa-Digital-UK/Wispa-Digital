import { adminNav } from "@/config/admin-nav";
import { isActivePath } from "@/lib/navigation";
import { can } from "@/lib/permissions";
import type { AdminActor } from "@/types/auth";
import type { AdminNavGroup } from "@/types/config";

/** The admin nav with items the actor's role can't use removed, and groups left empty dropped. */
export function adminNavFor(actor: AdminActor): AdminNavGroup[] {
  return adminNav
    .map((group) => ({ ...group, items: group.items.filter((item) => !item.permission || can(actor.role, item.permission)) }))
    .filter((group) => group.items.length > 0);
}

/** Dashboard matches exactly; other sections also match their sub-pages. */
export function isNavItemActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : isActivePath(pathname, href);
}
