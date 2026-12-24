import { Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { employmentTypes } from "@/config/options";
import { hiringPaths } from "@/lib/hiring-links";
import { buttonClasses } from "@/lib/ui-classes";
import type { JobFilterBarProps } from "@/types/hiring";

const labelClass = "mb-1 block text-[11px] font-medium text-ink-500";

/** Search and filters for the job list, as a plain GET form so every filtered view has its own link. */
export function JobFilterBar({ filters, departments, locations, resetHref }: JobFilterBarProps) {
  const active = Boolean(filters.search || filters.department || filters.type || filters.location);
  return (
    <form
      action={hiringPaths.jobs}
      role="search"
      aria-label="Filter jobs"
      className="grid gap-3 rounded-2xl bg-card p-4 shadow-soft ring-1 ring-line sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.6fr)_repeat(3,minmax(0,1fr))_auto]"
    >
      {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
      <div className="sm:col-span-2 lg:col-span-1">
        <label htmlFor="job-search" className={labelClass}>
          Search
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <Input id="job-search" name="search" type="search" defaultValue={filters.search} placeholder="Title, department or location" className="pl-9" />
        </div>
      </div>
      <div>
        <label htmlFor="job-department" className={labelClass}>
          Department
        </label>
        <Select id="job-department" name="department" defaultValue={filters.department ?? ""}>
          <option value="">Every department</option>
          {departments.map((department) => (
            <option key={department.value} value={department.value}>
              {department.label}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="job-type" className={labelClass}>
          Employment type
        </label>
        <Select id="job-type" name="type" defaultValue={filters.type ?? ""}>
          <option value="">Any type</option>
          {employmentTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="job-location" className={labelClass}>
          Location
        </label>
        <Select id="job-location" name="location" defaultValue={filters.location ?? ""}>
          <option value="">Anywhere</option>
          {locations.map((location) => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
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
