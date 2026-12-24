import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { atsStages } from "@/config/ats";
import { applicantsHref, hiringPaths } from "@/lib/hiring-links";
import { cn } from "@/lib/utils";
import type { PipelineCardProps } from "@/types/admin";
import { APPLICATION_STATUSES } from "@/types/models/inbox";

/** Where every applicant is in hiring: one bar split by stage, with each stage's count beside its name. */
export function PipelineCard({ counts }: PipelineCardProps) {
  const total = counts.all;
  return (
    <section aria-labelledby="pipeline" className="rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="pipeline" className="text-lg">
          Hiring pipeline
        </h2>
        <Link href={hiringPaths.applicants} className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-700 hover:underline">
          Board <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-1 text-sm text-ink-500">
        <span className="font-semibold text-ink-950 tabular-nums">{total}</span> {total === 1 ? "applicant" : "applicants"} in total
      </p>
      <div className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full bg-ink-50" aria-hidden="true">
        {total
          ? APPLICATION_STATUSES.filter((status) => counts[status] > 0).map((status) => (
              <span key={status} className={cn("h-full first:rounded-l-full last:rounded-r-full", atsStages[status].dot)} style={{ flexGrow: counts[status] }} />
            ))
          : null}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
        {APPLICATION_STATUSES.map((status) => (
          <li key={status}>
            <Link href={applicantsHref({ status })} className="flex items-center gap-2 rounded-lg text-[13px] text-ink-700 hover:text-ink-950">
              <span className={cn("size-2 rounded-full", atsStages[status].dot)} aria-hidden="true" />
              {atsStages[status].label}
              <span className="ml-auto font-semibold text-ink-950 tabular-nums">{counts[status]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
