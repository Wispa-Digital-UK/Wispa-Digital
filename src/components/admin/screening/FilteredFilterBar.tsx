import { Search } from "lucide-react";
import { FilterForm } from "@/components/admin/FilterForm";
import { AppliedDates } from "@/components/admin/hiring/AppliedDates";
import { MoreOptions } from "@/components/admin/MoreOptions";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { atsStages } from "@/config/ats";
import { SCREENING_BANDS } from "@/config/screening";
import { todayIn } from "@/lib/dates";
import { hiringPaths } from "@/lib/hiring-links";
import type { FilteredFilterBarProps } from "@/types/screening";
import { APPLICATION_STATUSES } from "@/types/models/inbox";

const labelClass = "mb-1 block text-[11px] font-medium text-ink-500";
const YEARS = [1, 2, 3, 5, 7, 10];

/** Search, job and score for Filtered Candidates, with the rest folded away. Applied as they change; the tab stays. */
export function FilteredFilterBar({ filters, departments, jobs, resetHref }: FilteredFilterBarProps) {
  const { view, ...rest } = filters;
  const active = Object.values(rest).some((value) => value !== undefined);
  const more = Boolean(filters.department || filters.years || filters.skill || filters.status || filters.from || filters.to);
  return (
    <FilterForm
      action={hiringPaths.filtered}
      values={{ ...filters }}
      label="Filter candidates"
      active={active}
      resetHref={resetHref}
      className="sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] [&>details]:order-last [&>details]:col-span-full"
    >
      {view && view !== "recommended" ? <input type="hidden" name="view" value={view} /> : null}
      <div>
        <label htmlFor="filtered-search" className={labelClass}>
          Search
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <Input id="filtered-search" name="q" type="search" maxLength={100} defaultValue={filters.q} placeholder="Name or email" className="pl-9" />
        </div>
      </div>
      <div>
        <label htmlFor="filtered-job" className={labelClass}>
          Job
        </label>
        <Select id="filtered-job" name="job" defaultValue={filters.job ?? ""}>
          <option value="">Every job</option>
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.label}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="filtered-score" className={labelClass}>
          CV match
        </label>
        <Select id="filtered-score" name="score" defaultValue={filters.score ? String(filters.score) : ""}>
          <option value="">Any score</option>
          {SCREENING_BANDS.filter((band) => band.from > 0).map((band) => (
            <option key={band.from} value={band.from}>
              {band.from}%+ ({band.label})
            </option>
          ))}
        </Select>
      </div>
      <MoreOptions label="More filters" open={more} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filtered-department" className={labelClass}>
            Department
          </label>
          <Select id="filtered-department" name="department" defaultValue={filters.department ?? ""}>
            <option value="">Every department</option>
            {departments.map((department) => (
              <option key={department.value} value={department.value}>
                {department.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="filtered-years" className={labelClass}>
            Experience
          </label>
          <Select id="filtered-years" name="years" defaultValue={filters.years ? String(filters.years) : ""}>
            <option value="">Any experience</option>
            {YEARS.map((years) => (
              <option key={years} value={years}>
                {years === 1 ? "1+ year" : `${years}+ years`}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="filtered-skill" className={labelClass}>
            Matching skill
          </label>
          <Input id="filtered-skill" name="skill" type="search" maxLength={80} defaultValue={filters.skill} placeholder="e.g. Shopify" />
        </div>
        <div>
          <label htmlFor="filtered-stage" className={labelClass}>
            Stage
          </label>
          <Select id="filtered-stage" name="status" defaultValue={filters.status ?? ""}>
            <option value="">Every stage</option>
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {atsStages[status].label}
              </option>
            ))}
          </Select>
        </div>
        <AppliedDates from={filters.from} to={filters.to} today={todayIn()} labelClass={labelClass} />
      </MoreOptions>
    </FilterForm>
  );
}
