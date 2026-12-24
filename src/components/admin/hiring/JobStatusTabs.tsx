import Link from "next/link";
import { jobStatuses } from "@/config/hiring";
import { cn } from "@/lib/utils";
import type { JobStatusTabsProps } from "@/types/hiring";
import { JOB_STATUSES } from "@/types/models/hiring";

/** All, Draft, Open, Paused and Closed, each with how many jobs match the other filters. State lives in the URL. */
export function JobStatusTabs({ status, counts, hrefs }: JobStatusTabsProps) {
  const tabs = [
    { key: "all", label: "All jobs", count: counts.all, href: hrefs.all, active: !status, dot: "bg-linear-to-br from-teal-300 to-cyan-400" },
    ...JOB_STATUSES.map((value) => ({
      key: value,
      label: jobStatuses[value].label,
      count: counts[value],
      href: hrefs[value],
      active: status === value,
      dot: jobStatuses[value].dot,
    })),
  ];
  return (
    <nav aria-label="Job status" className="flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-card p-1 shadow-soft ring-1 ring-line ring-inset">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-400",
            tab.active ? "bg-ink-950/[0.06] text-ink-950 ring-1 ring-ink-950/10 ring-inset" : "text-ink-500 hover:bg-ink-50 hover:text-ink-900",
          )}
        >
          <span className={cn("size-2 shrink-0 rounded-full", tab.dot)} aria-hidden="true" />
          {tab.label}
          <span
            className={cn(
              "min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px] font-semibold tabular-nums",
              tab.active ? "bg-linear-to-r from-teal-400 to-cyan-400 text-on-accent" : "bg-ink-950/[0.05] text-ink-600",
            )}
          >
            {tab.count}
          </span>
        </Link>
      ))}
    </nav>
  );
}
