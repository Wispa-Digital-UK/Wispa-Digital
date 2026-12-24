import { Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { atsStages } from "@/config/ats";
import { buttonClasses } from "@/lib/ui-classes";
import type { ApplicantFilterBarProps } from "@/types/hiring";
import { APPLICATION_STATUSES } from "@/types/models/inbox";

const labelClass = "mb-1 block text-[11px] font-medium text-ink-500";

/**
 * Search and filters for every applicant list, as a plain GET form so each filtered view has its own link. Dates are
 * the day the application arrived, in London.
 */
export function ApplicantFilterBar({ action, filters, departments, jobs, showStatus = false, resetHref }: ApplicantFilterBarProps) {
  const active = Boolean(filters.q || filters.department || filters.job || filters.from || filters.to || filters.rating || (showStatus && filters.status));
  return (
    <form
      action={action}
      role="search"
      aria-label="Filter applicants"
      className="grid gap-3 rounded-2xl bg-card p-4 shadow-soft ring-1 ring-line sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[minmax(200px,1.5fr)_repeat(6,minmax(0,1fr))_auto]"
    >
      {!showStatus && filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
      <div className="sm:col-span-2 lg:col-span-4 xl:col-span-1">
        <label htmlFor="applicant-search" className={labelClass}>
          Search
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <Input id="applicant-search" name="q" type="search" defaultValue={filters.q} placeholder="Name or email" className="pl-9" />
        </div>
      </div>
      <div>
        <label htmlFor="applicant-department" className={labelClass}>
          Department
        </label>
        <Select id="applicant-department" name="department" defaultValue={filters.department ?? ""}>
          <option value="">Every department</option>
          {departments.map((department) => (
            <option key={department.value} value={department.value}>
              {department.label}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="applicant-job" className={labelClass}>
          Job
        </label>
        <Select id="applicant-job" name="job" defaultValue={filters.job ?? ""}>
          <option value="">Every job</option>
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.label}
            </option>
          ))}
        </Select>
      </div>
      {showStatus ? (
        <div>
          <label htmlFor="applicant-stage" className={labelClass}>
            Stage
          </label>
          <Select id="applicant-stage" name="status" defaultValue={filters.status ?? ""}>
            <option value="">Every stage</option>
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {atsStages[status].label}
              </option>
            ))}
          </Select>
        </div>
      ) : null}
      <div>
        <label htmlFor="applicant-from" className={labelClass}>
          Applied from
        </label>
        <Input id="applicant-from" name="from" type="date" defaultValue={filters.from} />
      </div>
      <div>
        <label htmlFor="applicant-to" className={labelClass}>
          Applied to
        </label>
        <Input id="applicant-to" name="to" type="date" defaultValue={filters.to} />
      </div>
      <div>
        <label htmlFor="applicant-rating" className={labelClass}>
          Rating
        </label>
        <Select id="applicant-rating" name="rating" defaultValue={filters.rating ? String(filters.rating) : ""}>
          <option value="">Any rating</option>
          {[5, 4, 3, 2, 1].map((stars) => (
            <option key={stars} value={stars}>
              {stars === 5 ? "5 stars" : `${stars}+ stars`}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4 xl:col-span-1">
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
