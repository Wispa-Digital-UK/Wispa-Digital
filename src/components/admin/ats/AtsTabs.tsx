import { LayoutGrid } from "lucide-react";
import { StageTile } from "@/components/admin/ats/StageTile";
import { atsStages } from "@/config/ats";
import { cn } from "@/lib/utils";
import type { AtsTabsProps } from "@/types/admin";
import { APPLICATION_STATUSES } from "@/types/models/inbox";

/** "All" (the board, with the whole pipeline as its meter) and a tile per stage with its share. State lives in the URL. */
export function AtsTabs({ status, counts, hrefs }: AtsTabsProps) {
  const share = (count: number) => (counts.all ? Math.round((count / counts.all) * 100) : 0);
  return (
    <nav aria-label="Hiring stages" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      <StageTile href={hrefs.all} label="All" count={counts.all} active={!status} marker={<LayoutGrid className="size-3.5 text-teal-400" aria-hidden="true" />}>
        {APPLICATION_STATUSES.map((value) =>
          counts[value] ? <span key={value} className={cn("h-full", atsStages[value].dot)} style={{ flexGrow: counts[value] }} /> : null,
        )}
      </StageTile>
      {APPLICATION_STATUSES.map((value) => (
        <StageTile
          key={value}
          href={hrefs[value]}
          label={atsStages[value].label}
          count={counts[value]}
          active={status === value}
          aside={`${share(counts[value])}%`}
          marker={<span className={cn("size-2 shrink-0 rounded-full", atsStages[value].dot)} aria-hidden="true" />}
        >
          <span className={cn("h-full rounded-full", atsStages[value].dot)} style={{ width: `${share(counts[value])}%` }} />
        </StageTile>
      ))}
    </nav>
  );
}
