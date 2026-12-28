import Link from "next/link";
import { adminIcons } from "@/components/admin/admin-icons";
import { MoreTabs } from "@/components/admin/shell/MoreTabs";
import { sectionTabsFor } from "@/lib/admin-nav";
import { requireAdmin } from "@/lib/session";
import { sectionTabClass } from "@/lib/ui-classes";
import type { SectionTabsProps } from "@/types/admin";

/**
 * The tabs across the top of a section that has one sidebar link (Projects, Hiring, Marketing), with its less used
 * pages under More. Only tabs the role can open show, and a section left with one tab shows none.
 */
export async function SectionTabs({ section, current }: SectionTabsProps) {
  const tabs = sectionTabsFor(await requireAdmin(), section);
  if (tabs.length < 2) return null;
  const more = tabs.filter((tab) => tab.more);
  return (
    <nav aria-label="Section" className="mb-6 flex max-w-full gap-1 rounded-2xl bg-card p-1 shadow-soft ring-1 ring-line ring-inset sm:inline-flex">
      {/* Only the tabs scroll on a narrow screen, so More is always in reach. */}
      <div className="flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:thin]">
        {tabs
          .filter((tab) => !tab.more)
          .map((tab) => {
            const Icon = adminIcons[tab.icon];
            const active = tab.href === current;
            return (
              <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined} className={sectionTabClass(active)}>
                <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                {tab.label}
              </Link>
            );
          })}
      </div>
      {more.length ? <MoreTabs tabs={more} current={current} /> : null}
    </nav>
  );
}
