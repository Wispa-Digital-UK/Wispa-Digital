import { departmentTone, jobBadgeTones, jobTypeLabel, workModeLabel } from "@/lib/careers";
import { formatNumericDate } from "@/lib/dates";
import { salaryLabel } from "@/lib/hiring";
import type { JobProps } from "@/types/site";
import { JobBadge } from "./JobBadge";

/** Under a job's title: its department, location, type and salary as badges, then when it was posted and closes. */
export function JobMeta({ job }: JobProps) {
  const pay = salaryLabel(job);
  return (
    <div className="grid gap-4">
      <ul className="flex flex-wrap gap-2" aria-label="Role details">
        <li>
          <JobBadge label={job.department} tone={departmentTone(job.department)} />
        </li>
        <li>
          <JobBadge label={job.location} tone={jobBadgeTones.plain} />
        </li>
        <li>
          <JobBadge label={jobTypeLabel(job)} tone={jobBadgeTones.plain} />
        </li>
        <li>
          <JobBadge label={workModeLabel(job)} tone={jobBadgeTones.plain} />
        </li>
        {pay ? (
          <li>
            <JobBadge label={pay} tone={jobBadgeTones.salary} />
          </li>
        ) : null}
      </ul>
      <p className="text-[14px] text-muted">
        Posted <time dateTime={job.postedAt.toISOString()}>{formatNumericDate(job.postedAt)}</time>
        {job.closesAt ? (
          <>
            {" · "}Closes <time dateTime={job.closesAt}>{formatNumericDate(job.closesAt)}</time>
          </>
        ) : null}
      </p>
    </div>
  );
}
