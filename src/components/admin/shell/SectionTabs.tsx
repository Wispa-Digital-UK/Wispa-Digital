import Link from "next/link";
import { adminIcons } from "@/components/admin/admin-icons";
import { sectionTabsFor } from "@/lib/admin-nav";
import { requireAdmin } from "@/lib/session";
import { cn } from "@/lib/utils";
import type { SectionTabsProps } from "@/types/admin";

/**
 * The tabs across the top of a section that has one sidebar link (Projects, Hiring, Marketing). Only tabs the role
 * can open show, and a section left with one tab shows none.
 */
export async function SectionTabs({ section, current }: SectionTabsProps) {
  const tabs = sectionTabsFor(await requireAdmin(), section);
  if (tabs.length < 2) return null;
  return (
    <nav aria-label="Section" className="mb-6 flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-card p-1 shadow-soft ring-1 ring-line ring-inset sm:inline-flex">
      {tabs.map((tab) => {
        const Icon = adminIcons[tab.icon];
        const active = tab.href === current;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-400",
              active ? "bg-linear-to-r from-teal-400 to-cyan-400 font-semibold text-on-accent shadow-[0_0_16px_rgb(45_212_191/0.3)]" : "text-ink-500 hover:bg-ink-50 hover:text-ink-900",
            )}
          >
            <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
