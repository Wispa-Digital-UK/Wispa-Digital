import { adminNav, adminSectionTabs } from "@/config/admin-nav";
import { isActivePath } from "@/lib/navigation";
import { can } from "@/lib/permissions";
import type { AdminActor } from "@/types/auth";
import type { AdminNavGroup, AdminNavItem, AdminSection, SectionTab } from "@/types/config";

/** The tabs of a section the actor's role can open. */
export function sectionTabsFor(actor: AdminActor, section: AdminSection): SectionTab[] {
  return adminSectionTabs[section].filter((tab) => !tab.permission || can(actor, tab.permission));
}

/** A section's link goes to the first of its tabs the actor can open and lights up on all of them; null if none. */
function resolveItem(actor: AdminActor, item: AdminNavItem): AdminNavItem | null {
  if (!item.section) return !item.permission || can(actor, item.permission) ? item : null;
  const tabs = sectionTabsFor(actor, item.section);
  if (!tabs.length) return null;
  return { ...item, href: tabs[0].href, also: tabs.map((tab) => tab.href) };
}

/** The admin nav with items the actor's role can't use removed, and groups left empty dropped. */
export function adminNavFor(actor: AdminActor): AdminNavGroup[] {
  return adminNav
    .map((group) => ({ ...group, items: group.items.map((item) => resolveItem(actor, item)).filter((item) => item !== null) }))
    .filter((group) => group.items.length > 0);
}

/** Dashboard matches exactly; other links also match their sub-pages and their section's other tabs. */
export function isNavItemActive(pathname: string, item: Pick<AdminNavItem, "href" | "also">): boolean {
  if (item.href === "/admin") return pathname === "/admin";
  return [item.href, ...(item.also ?? [])].some((href) => isActivePath(pathname, href));
}
