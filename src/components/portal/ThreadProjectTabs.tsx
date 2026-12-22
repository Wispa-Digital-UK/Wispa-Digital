import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ThreadProjectTabsProps } from "@/types/portal";

/** Narrows the Messages page to one project, each with how many messages are new there. */
export function ThreadProjectTabs({ tabs }: ThreadProjectTabsProps) {
  return (
    <nav aria-label="Conversations by project" className="-mx-1 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1.5">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              scroll={false}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap ring-1 transition-colors duration-150 ring-inset",
                tab.active ? "bg-accent-400/15 text-ink-950 ring-accent-400/40" : "text-ink-600 ring-line hover:bg-paper/60 hover:text-ink-950",
              )}
            >
              {tab.label}
              {tab.unread ? (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent-400 px-1.5 text-[11px] font-semibold text-on-accent tabular-nums">
                  {tab.unread}
                  <span className="sr-only"> unread</span>
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
