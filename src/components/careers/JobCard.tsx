import Link from "next/link";
import { Arrow } from "@/components/icons";
import { departmentTone, jobBadgeTones, jobTypeLabel, workModeLabel } from "@/lib/careers";
import { jobPath } from "@/lib/content-paths";
import type { JobCardProps } from "@/types/site";
import { JobBadge } from "./JobBadge";

/**
 * An open job as a card: its department and work mode, title, a line on the role, then where, what and pay.
 * The title's link stretches over the whole card, so one tab stop opens the job.
 */
export function JobCard({ job }: JobCardProps) {
  return (
    <article
      className="group relative isolate flex flex-col gap-5 rounded-[22px] bg-surface p-[clamp(22px,2.2vw,30px)] shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] transition-[box-shadow,translate] duration-500 ease-out-expo hover:-translate-y-1 hover:shadow-[inset_0_0_0_1px_var(--accent),0_30px_70px_-34px_var(--glow)] has-focus-visible:shadow-[inset_0_0_0_2px_var(--accent),var(--shadow)]"
      data-reveal
    >
      <div className="flex flex-wrap gap-2">
        <JobBadge label={job.department} tone={departmentTone(job.department)} />
        <JobBadge label={workModeLabel(job)} tone={jobBadgeTones.plain} />
      </div>
      <div className="grid gap-2.5">
        <h3 className="font-display text-[clamp(23px,2vw,30px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance">
          <Link href={jobPath(job.slug)} className="outline-none after:absolute after:inset-0 after:rounded-[22px]">
            {job.title}
          </Link>
        </h3>
        <p className="line-clamp-2 text-[15.5px] leading-[1.55] text-fg-2">{job.summary}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-5 gap-y-4 border-t border-line pt-5">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[14px] text-muted">
          <span>{job.location}</span>
          <span aria-hidden="true">·</span>
          <span>{jobTypeLabel(job)}</span>
          {job.salaryRange ? <JobBadge label={job.salaryRange} tone={jobBadgeTones.salary} /> : null}
        </p>
        <span className="inline-flex items-center gap-2.5 text-[14.5px] font-semibold transition-colors duration-300 group-hover:text-accent" aria-hidden="true">
          View details
          <i className="grid size-8 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] [transition:background-color_0.4s,color_0.4s,rotate_0.6s_var(--ease-out-expo)] group-hover:rotate-45 group-hover:bg-accent group-hover:text-accent-ink [&_svg]:size-3">
            <Arrow />
          </i>
        </span>
      </div>
    </article>
  );
}
