import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { Select } from "@/components/ui/Select";
import { interviewStatuses } from "@/config/hiring";
import { hiringPaths } from "@/lib/hiring-links";
import { buttonClasses } from "@/lib/ui-classes";
import type { InterviewFilterBarProps } from "@/types/hiring";
import { INTERVIEW_STATUSES } from "@/types/models/hiring";

const labelClass = "mb-1 block text-[11px] font-medium text-ink-500";

/** Department, interviewer and status filters for the Interviews workspace, as a GET form; the tab and layout are kept. */
export function InterviewFilterBar({ filters, departments, interviewers, resetHref }: InterviewFilterBarProps) {
  const active = Boolean(filters.department || filters.interviewer || filters.status);
  return (
    <form action={hiringPaths.interviews} role="search" aria-label="Filter interviews" className="grid gap-3 rounded-2xl bg-card p-4 shadow-soft ring-1 ring-line sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
      {filters.view !== "upcoming" ? <input type="hidden" name="view" value={filters.view} /> : null}
      {filters.layout !== "list" ? <input type="hidden" name="layout" value={filters.layout} /> : null}
      {filters.week ? <input type="hidden" name="week" value={filters.week} /> : null}
      <div>
        <label htmlFor="interview-department" className={labelClass}>
          Department
        </label>
        <Select id="interview-department" name="department" defaultValue={filters.department ?? ""}>
          <option value="">Every department</option>
          {departments.map((department) => (
            <option key={department.value} value={department.value}>
              {department.label}
            </option>
          ))}
        </Select>
      </div>
      {interviewers.length ? (
        <div>
          <label htmlFor="interview-person" className={labelClass}>
            Interviewer
          </label>
          <Select id="interview-person" name="interviewer" defaultValue={filters.interviewer ?? ""}>
            <option value="">Anyone</option>
            {interviewers.map((person) => (
              <option key={person.value} value={person.value}>
                {person.label}
              </option>
            ))}
          </Select>
        </div>
      ) : null}
      <div>
        <label htmlFor="interview-status" className={labelClass}>
          Status
        </label>
        <Select id="interview-status" name="status" defaultValue={filters.status ?? ""}>
          <option value="">Any status</option>
          {INTERVIEW_STATUSES.map((status) => (
            <option key={status} value={status}>
              {interviewStatuses[status].label}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex items-end gap-2">
        <button type="submit" className={buttonClasses("secondary", "md")}>
          <SlidersHorizontal aria-hidden="true" /> Apply
        </button>
        {active ? (
          <Link href={resetHref} className={buttonClasses("ghost", "md")}>
            Reset
          </Link>
        ) : null}
      </div>
    </form>
  );
}
