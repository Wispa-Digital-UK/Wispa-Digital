import Link from "next/link";
import { projectTabLabels } from "@/config/projects";
import { projectTabHref } from "@/lib/projects";
import { cn } from "@/lib/utils";
import type { ProjectTabsProps } from "@/types/admin";

/** The workspace's tabs, as links (the tab lives in the URL, so it can be shared and kept on refresh). */
export function ProjectTabs({ projectId, current, tabs }: ProjectTabsProps) {
  return (
    <nav aria-label="Project sections" className="-mx-1 mb-6 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1 border-b border-line">
        {tabs.map(({ tab, count, alert }) => {
          const active = tab === current;
          return (
            <li key={tab}>
              <Link
                href={projectTabHref(projectId, tab)}
                aria-current={active ? "page" : undefined}
                scroll={false}
                className={cn(
                  "relative inline-flex h-10 items-center gap-1.5 px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
                  "after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors",
                  active ? "text-ink-950 after:bg-accent-500" : "text-ink-500 after:bg-transparent hover:text-ink-900",
                )}
              >
                {projectTabLabels[tab]}
                {count ? (
                  <span
                    className={cn(
                      "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                      alert ? "bg-danger-50 text-danger-700" : "bg-ink-100 text-ink-600",
                    )}
                  >
                    {count}
                    {alert ? <span className="sr-only">, needs attention</span> : null}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
