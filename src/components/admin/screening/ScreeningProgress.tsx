import { ChevronDown, RefreshCw, TriangleAlert } from "lucide-react";
import { checkNowAction } from "@/app/admin/(shell)/hiring/filtered/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { JobProgressRow } from "@/components/admin/screening/JobProgressRow";
import { LocalTime } from "@/components/ui/LocalTime";
import type { ScreeningProgressProps } from "@/types/screening";

const count = (value: number) => value.toLocaleString("en-GB");

/** How far the CV checks are, in one line; open it for each job. It opens by itself while there is something to see. */
export function ScreeningProgress({ jobs, health, canRun }: ScreeningProgressProps) {
  const left = jobs.reduce((total, job) => total + (job.enabled ? job.waiting + job.running : 0), 0);
  const { problem } = health;
  return (
    <details open={left > 0 || problem !== null} className="group/progress rounded-2xl bg-card shadow-soft ring-1 ring-line">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 text-sm [&::-webkit-details-marker]:hidden">
        <span className="font-medium text-ink-900">{left ? `Checking CVs: ${count(left)} to go` : "All CVs are checked"}</span>
        {health.lastRunAt ? (
          <span className="text-[13px] text-ink-500">
            Last checked <LocalTime value={health.lastRunAt} format="relative" />
          </span>
        ) : null}
        <ChevronDown className="ml-auto size-4 text-ink-400 transition-transform duration-150 group-open/progress:rotate-180" aria-hidden="true" />
      </summary>
      <div className="grid gap-5 border-t border-line px-5 py-5">
        {problem ? (
          <p className="flex items-start gap-2 rounded-xl bg-warning-50 px-4 py-3 text-[13px] leading-5 text-warning-700 ring-1 ring-warning-600/20 ring-inset">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {problem}
          </p>
        ) : null}
        <ul className="grid max-h-96 gap-5 overflow-y-auto">
          {jobs.map((job) => (
            <JobProgressRow key={job.jobId} job={job} canRun={canRun} />
          ))}
        </ul>
        {canRun && left ? (
          <div>
            <ActionButton action={checkNowAction}>
              <RefreshCw aria-hidden="true" /> Check now
            </ActionButton>
          </div>
        ) : null}
      </div>
    </details>
  );
}
