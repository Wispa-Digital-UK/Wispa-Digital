import Link from "next/link";
import { departmentColors } from "@/config/hiring";
import { jobsHref } from "@/lib/hiring-links";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { DepartmentBreakdownProps } from "@/types/hiring";

/** Hiring by department: open jobs and applicants for each, with a bar against the busiest one. */
export function DepartmentBreakdown({ rows }: DepartmentBreakdownProps) {
  const most = Math.max(1, ...rows.map((row) => row.applicants));
  return (
    <section aria-labelledby="hiring-departments" className="rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset">
      <h2 id="hiring-departments" className="text-lg">
        By department
      </h2>
      {rows.length ? (
        <ul className="mt-4 space-y-4">
          {rows.map((row) => (
            <li key={row.id}>
              <div className="flex items-baseline justify-between gap-3">
                <Link href={jobsHref({ department: row.id })} className="flex min-w-0 items-center gap-2 text-sm font-medium text-ink-900 hover:text-accent-700">
                  <span className={cn("size-2 shrink-0 rounded-full", departmentColors[row.color].dot)} aria-hidden="true" />
                  <span className="truncate">{row.name}</span>
                </Link>
                <span className="shrink-0 text-xs text-ink-500 tabular-nums">
                  {plural(row.openJobs, "open job")} · {plural(row.applicants, "applicant")}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-50" aria-hidden="true">
                <span className={cn("block h-full rounded-full", departmentColors[row.color].dot)} style={{ width: `${(row.applicants / most) * 100}%` }} />
              </div>
              {row.applicants ? (
                <p className="mt-1.5 text-xs text-ink-500 tabular-nums">
                  {row.newApplicants} new · {row.interviewing} interviewing · {row.selected} selected
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ink-500">Departments show up here once they have jobs.</p>
      )}
    </section>
  );
}
