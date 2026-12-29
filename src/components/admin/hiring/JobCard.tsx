import { BriefcaseBusiness, MapPin, PoundSterling, UsersRound } from "lucide-react";
import Link from "next/link";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { JobActionsMenu } from "@/components/admin/hiring/JobActionsMenu";
import { JobDeadline } from "@/components/admin/hiring/JobDeadline";
import { JobStatusBadge } from "@/components/admin/hiring/JobStatusBadge";
import { JobStatusButton } from "@/components/admin/hiring/JobStatusButton";
import { jobTypeLabel, workModeLabel } from "@/lib/careers";
import { formatDate } from "@/lib/dates";
import { salaryLabel } from "@/lib/hiring";
import { applicantsHref, jobEditHref } from "@/lib/hiring-links";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { JobCardProps } from "@/types/hiring";

const termClass = "text-[11px] font-medium tracking-wide text-ink-400 uppercase";

/**
 * One job in the list: department, status and title first, then the facts HR scans for (applicants, when it went
 * live, its deadline), then what can be done with it. A draft offers Publish right on the row.
 */
export function JobCard({ job, today, access, last }: JobCardProps) {
  const pay = salaryLabel(job);
  const menuJob = { id: job.id, title: job.title, slug: job.slug, status: job.status, position: job.position, applicationCount: job.applicationCount };
  return (
    <article
      aria-labelledby={`job-${job.id}`}
      className={cn(
        "rounded-2xl border border-ink-950/[0.07] bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[border-color,box-shadow] duration-200 sm:p-5",
        "hover:border-ink-950/15 hover:shadow-[0_16px_40px_-28px_rgb(0_0_0/0.55)]",
        job.status === "closed" && "bg-card/70",
      )}
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <DepartmentChip name={job.department} color={job.departmentColor} />
            <JobStatusBadge status={job.status} />
            {job.positionsCount > 1 || job.hiredCount ? (
              <span className="inline-flex h-6 items-center gap-1 rounded-md bg-ink-950/[0.04] px-2 text-xs font-medium text-ink-600 ring-1 ring-ink-950/[0.06] ring-inset">
                <UsersRound className="size-3" aria-hidden="true" />
                {job.hiredCount ? `${job.hiredCount} of ${job.positionsCount} filled` : plural(job.positionsCount, "position")}
              </span>
            ) : null}
          </div>
          <h3 id={`job-${job.id}`} className="mt-2.5 truncate text-base font-semibold text-ink-950">
            {access.edit ? (
              <Link href={jobEditHref(job.id)} className="rounded hover:text-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-400">
                {job.title}
              </Link>
            ) : (
              job.title
            )}
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-500 [&_svg]:size-3.5 [&_svg]:text-ink-400">
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" />
              {job.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BriefcaseBusiness aria-hidden="true" />
              {jobTypeLabel(job)} · {workModeLabel(job)}
            </span>
            {pay ? (
              <span className="inline-flex items-center gap-1.5">
                <PoundSterling aria-hidden="true" />
                {pay}
              </span>
            ) : null}
          </p>
        </div>

        <dl className="grid grid-cols-3 gap-4 border-t border-line pt-4 xl:w-[400px] xl:shrink-0 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6">
          <div className="min-w-0">
            <dt className={termClass}>Applicants</dt>
            <dd className="mt-1 flex items-baseline gap-2">
              <Link
                href={applicantsHref({ job: job.id })}
                aria-label={`${plural(job.applicationCount, "applicant")} for ${job.title}`}
                className="font-display text-xl leading-none font-semibold text-ink-950 tabular-nums hover:text-accent-700"
              >
                {job.applicationCount}
              </Link>
              {job.newApplicationCount ? (
                <span className="rounded-full bg-cyan-400/10 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-700 ring-1 ring-cyan-400/30 ring-inset dark:text-cyan-300">
                  {job.newApplicationCount} new
                </span>
              ) : null}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className={termClass}>Published</dt>
            <dd className="mt-1 text-[13px] font-medium text-ink-900 tabular-nums">{job.publishedAt ? formatDate(job.publishedAt) : <span className="text-ink-400">Not yet</span>}</dd>
          </div>
          <div className="min-w-0">
            <dt className={termClass}>Deadline</dt>
            <dd className="mt-1">
              <JobDeadline closesAt={job.closesAt} today={today} status={job.status} />
            </dd>
          </div>
        </dl>

        <div className="flex items-center justify-end gap-2">
          {job.status === "draft" && access.publish ? <JobStatusButton job={menuJob} change="publish" /> : null}
          <JobActionsMenu job={menuJob} access={access} last={last} />
        </div>
      </div>
    </article>
  );
}
