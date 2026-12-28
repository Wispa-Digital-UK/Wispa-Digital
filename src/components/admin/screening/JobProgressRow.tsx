import Link from "next/link";
import { cancelWaitingAction, recheckJobAction } from "@/app/admin/(shell)/hiring/filtered/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { filteredHref } from "@/lib/hiring-links";
import { plural } from "@/lib/text";
import type { JobProgressRowProps } from "@/types/screening";

const count = (value: number) => value.toLocaleString("en-GB");

/** One job's screening: how many CVs are done, and what can be done about the rest. */
export function JobProgressRow({ job, canRun }: JobProgressRowProps) {
  const details = [
    job.enabled ? null : "Screening is off, so waiting CVs are paused",
    job.running ? `${count(job.running)} being checked` : null,
    job.waiting ? `${count(job.waiting)} waiting` : null,
    job.notAllowed ? `${count(job.notAllowed)} left out: applied without being told about the check` : null,
  ].filter(Boolean);
  return (
    <li className="grid gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Link href={filteredHref({ view: "all", job: job.jobId })} className="text-sm font-medium text-ink-900 hover:text-accent-700">
          {job.title}
        </Link>
        <span className="text-[13px] text-ink-600 tabular-nums">
          {count(job.analysed)} of {count(job.total)} CVs analysed
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-ink-950/[0.06]"
        role="progressbar"
        aria-label={`CVs analysed for ${job.title}`}
        aria-valuemin={0}
        aria-valuemax={job.total}
        aria-valuenow={job.analysed}
      >
        <span className="block h-full rounded-full bg-linear-to-r from-teal-400 to-cyan-400" style={{ width: `${job.total ? (job.analysed / job.total) * 100 : 0}%` }} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-500">
        {details.length ? <span>{details.join(" · ")}</span> : null}
        {job.review ? (
          <Link href={filteredHref({ view: "review", job: job.jobId })} className="font-medium text-warning-700 hover:underline">
            {count(job.review)} to read by hand
          </Link>
        ) : null}
        {canRun && job.enabled && job.outdated ? (
          <ActionButton
            action={recheckJobAction.bind(null, job.jobId)}
            variant="ghost"
            confirm={{
              title: `Check ${plural(job.outdated, "CV")} again?`,
              body: "The criteria changed since these were checked, or the check failed. Current results stay until the new ones are in.",
              confirmLabel: "Check again",
            }}
          >
            Recheck {plural(job.outdated, "CV")}
          </ActionButton>
        ) : null}
        {canRun && job.waiting ? (
          <ActionButton
            action={cancelWaitingAction.bind(null, job.jobId)}
            variant="ghost"
            confirm={{ title: `Take ${plural(job.waiting, "CV")} out of the queue?`, body: "They aren’t checked unless you ask for it later. CVs already being checked finish.", confirmLabel: "Take out" }}
          >
            Cancel waiting
          </ActionButton>
        ) : null}
      </div>
    </li>
  );
}
