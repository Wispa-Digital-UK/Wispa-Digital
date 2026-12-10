import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { atsStages } from "@/config/ats";
import { cn } from "@/lib/utils";
import type { AtsTabsProps } from "@/types/admin";
import { APPLICATION_STATUSES } from "@/types/models/inbox";

const tabClass =
  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200";

/** "All" (the board) and one tab per stage, each with its count. State lives in the URL. */
export function AtsTabs({ status, counts, hrefs }: AtsTabsProps) {
  return (
    <nav aria-label="Hiring stages" className="flex gap-1 overflow-x-auto rounded-full bg-card p-1 shadow-soft ring-1 ring-line">
      <Link
        href={hrefs.all}
        aria-current={!status ? "page" : undefined}
        className={cn(tabClass, !status ? "bg-ink-950 text-card shadow-raised" : "text-ink-600 hover:bg-paper hover:text-ink-950")}
      >
        <LayoutGrid className="size-3.5" aria-hidden="true" /> All
        <span className={cn("text-xs tabular-nums", !status ? "text-card/60" : "text-ink-400")}>{counts.all}</span>
      </Link>
      {APPLICATION_STATUSES.map((value) => {
        const active = status === value;
        return (
          <Link
            key={value}
            href={hrefs[value]}
            aria-current={active ? "page" : undefined}
            className={cn(tabClass, active ? "bg-ink-950 text-card shadow-raised" : "text-ink-600 hover:bg-paper hover:text-ink-950")}
          >
            <span className={cn("size-1.5 rounded-full", atsStages[value].dot)} aria-hidden="true" />
            {atsStages[value].label}
            <span className={cn("text-xs tabular-nums", active ? "text-card/60" : "text-ink-400")}>{counts[value]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
