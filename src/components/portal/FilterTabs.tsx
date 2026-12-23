import Link from "next/link";
import { cn } from "@/lib/utils";
import type { FilterTabsProps } from "@/types/portal";

/** A scrolling row of filters as links, each with a count when there's something there: projects, kinds of file. */
export function FilterTabs({ tabs, label, countLabel }: FilterTabsProps) {
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1.5">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              scroll={false}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium whitespace-nowrap ring-1 transition-colors duration-150 ring-inset",
                tab.active ? "bg-accent-400/15 text-ink-950 ring-accent-400/40" : "text-ink-600 ring-line hover:bg-paper/60 hover:text-ink-950",
              )}
            >
              {tab.label}
              {tab.count ? (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent-400 px-1.5 text-[11px] font-semibold text-on-accent tabular-nums">
                  {tab.count}
                  <span className="sr-only">{countLabel}</span>
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
