import { FilterForm } from "@/components/admin/FilterForm";
import { Select } from "@/components/ui/Select";
import { interviewStatuses } from "@/config/hiring";
import { hiringPaths } from "@/lib/hiring-links";
import type { InterviewFilterBarProps } from "@/types/hiring";
import { INTERVIEW_STATUSES } from "@/types/models/hiring";

const labelClass = "mb-1 block text-[11px] font-medium text-ink-500";

/** Department, interviewer and status filters for the Interviews workspace, applied as they change; the tab and layout are kept. */
export function InterviewFilterBar({ filters, departments, interviewers, resetHref }: InterviewFilterBarProps) {
  const { department, interviewer, status, week } = filters;
  const view = filters.view === "upcoming" ? undefined : filters.view;
  const layout = filters.layout === "list" ? undefined : filters.layout;
  return (
    <FilterForm
      action={hiringPaths.interviews}
      values={{ department, interviewer, status, view, layout, week }}
      label="Filter interviews"
      active={Boolean(department || interviewer || status)}
      resetHref={resetHref}
      className="sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]"
    >
      {view ? <input type="hidden" name="view" value={view} /> : null}
      {layout ? <input type="hidden" name="layout" value={layout} /> : null}
      {week ? <input type="hidden" name="week" value={week} /> : null}
      <div>
        <label htmlFor="interview-department" className={labelClass}>
          Department
        </label>
        <Select id="interview-department" name="department" defaultValue={department ?? ""}>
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
          <Select id="interview-person" name="interviewer" defaultValue={interviewer ?? ""}>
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
        <Select id="interview-status" name="status" defaultValue={status ?? ""}>
          <option value="">Any status</option>
          {INTERVIEW_STATUSES.map((value) => (
            <option key={value} value={value}>
              {interviewStatuses[value].label}
            </option>
          ))}
        </Select>
      </div>
    </FilterForm>
  );
}
