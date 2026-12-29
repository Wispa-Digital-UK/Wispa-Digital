import { FilterForm } from "@/components/admin/FilterForm";
import { Select } from "@/components/ui/Select";
import { hiringPaths } from "@/lib/hiring-links";
import type { JobPickerProps } from "@/types/reports";

/** Which job the report is about, applied as it changes. */
export function JobPicker({ jobs, job, view }: JobPickerProps) {
  return (
    <FilterForm action={hiringPaths.reports} values={{ job, view }} label="Pick a job" active={false} resetHref={hiringPaths.reports} className="sm:max-w-xl lg:grid-cols-[minmax(0,1fr)_auto]">
      <input type="hidden" name="view" value={view} />
      <div>
        <label htmlFor="report-job" className="filter-label">
          Job
        </label>
        <Select id="report-job" name="job" defaultValue={job}>
          {jobs.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
              {item.approved ? "" : " (scoring not set up)"}
            </option>
          ))}
        </Select>
      </div>
    </FilterForm>
  );
}
