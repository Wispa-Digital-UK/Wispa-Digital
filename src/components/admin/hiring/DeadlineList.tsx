import Link from "next/link";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { JobDeadline } from "@/components/admin/hiring/JobDeadline";
import { jobEditHref } from "@/lib/hiring-links";
import type { DeadlineListProps } from "@/types/hiring";

/** Open jobs with a deadline coming up, soonest first. Past it, a job drops off the Careers page on its own. */
export function DeadlineList({ jobs, today }: DeadlineListProps) {
  return (
    <section aria-labelledby="hiring-deadlines" className="rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset">
      <h2 id="hiring-deadlines" className="text-lg">
        Upcoming deadlines
      </h2>
      {jobs.length ? (
        <ul className="mt-3 divide-y divide-line">
          {jobs.map((job) => (
            <li key={job.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <Link href={jobEditHref(job.id)} className="block truncate text-sm font-medium text-ink-950 hover:text-accent-700">
                  {job.title}
                </Link>
                <DepartmentChip name={job.department} color={job.departmentColor} className="mt-1.5" />
              </div>
              <div className="shrink-0 text-right">
                <JobDeadline closesAt={job.closesAt} today={today} status={job.status} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ink-500">No open job has a deadline coming up.</p>
      )}
    </section>
  );
}
