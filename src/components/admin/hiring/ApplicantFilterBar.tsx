import { Search } from "lucide-react";
import { FilterForm } from "@/components/admin/FilterForm";
import { AppliedDates } from "@/components/admin/hiring/AppliedDates";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { atsStages } from "@/config/ats";
import { todayIn } from "@/lib/dates";
import type { ApplicantFilterBarProps } from "@/types/hiring";
import { APPLICATION_STATUSES } from "@/types/models/inbox";

const labelClass = "filter-label";

/**
 * Search and filters for every applicant list, applied as they change; each filtered view has its own link. Dates are
 * the day the application arrived, in London.
 */
export function ApplicantFilterBar({ action, filters, departments, jobs, showStatus = false, resetHref }: ApplicantFilterBarProps) {
  const active = Boolean(filters.q || filters.department || filters.job || filters.from || filters.to || filters.rating || filters.late || (showStatus && filters.status));
  return (
    <FilterForm
      action={action}
      values={{ ...filters }}
      label="Filter applicants"
      active={active}
      resetHref={resetHref}
      className="sm:grid-cols-2 lg:grid-cols-5"
    >
      {!showStatus && filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
      {filters.sort ? <input type="hidden" name="sort" value={filters.sort} /> : null}
      <div className="sm:col-span-2 lg:col-span-1">
        <label htmlFor="applicant-search" className={labelClass}>
          Search
        </label>
        <div className="relative">
          <Search className="search-icon" aria-hidden="true" />
          <Input id="applicant-search" name="q" type="search" maxLength={100} defaultValue={filters.q} placeholder="Name or email" className="pl-9" />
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
      <div>
        <label htmlFor="applicant-late" className={labelClass}>
          Waiting
        </label>
        <Select id="applicant-late" name="late" defaultValue={filters.late ?? ""}>
          <option value="">Any time</option>
          <option value="yes">Too long</option>
        </Select>
      </div>
      <AppliedDates from={filters.from} to={filters.to} today={todayIn()} labelClass={labelClass} />
    </FilterForm>
  );
}
