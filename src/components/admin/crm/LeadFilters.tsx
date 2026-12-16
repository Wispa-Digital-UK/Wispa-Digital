import { Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { leadPriorityLabels, leadSourceLabels } from "@/config/crm";
import { buttonClasses } from "@/lib/ui-classes";
import type { LeadFiltersProps } from "@/types/admin";
import { LEAD_PRIORITIES, LEAD_SOURCES } from "@/types/models/crm";

const labelClass = "mb-1 block text-[11px] font-medium text-ink-500";

/** Search and filters for the pipeline, as a plain GET form so every filtered view has its own link. */
export function LeadFilters({ filters, view, team, resetHref }: LeadFiltersProps) {
  const active = Boolean(filters.search || filters.assignee || filters.source || filters.priority || filters.from || filters.to);
  return (
    <form action="/admin/leads" className="grid gap-3 rounded-2xl bg-card p-4 shadow-soft ring-1 ring-line sm:grid-cols-2 lg:grid-cols-[minmax(200px,1.6fr)_repeat(3,minmax(0,1fr))_auto] xl:grid-cols-[minmax(220px,1.6fr)_repeat(5,minmax(0,1fr))_auto]">
      <input type="hidden" name="view" value={view} />
      {filters.stage ? <input type="hidden" name="stage" value={filters.stage} /> : null}
      <div className="sm:col-span-2 lg:col-span-1">
        <label htmlFor="lead-search" className={labelClass}>
          Search
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <Input id="lead-search" name="search" type="search" defaultValue={filters.search} placeholder="Name, email or company" className="pl-9" />
        </div>
      </div>
      <div>
        <label htmlFor="lead-assignee" className={labelClass}>
          Owner
        </label>
        <Select id="lead-assignee" name="assignee" defaultValue={filters.assignee ?? ""}>
          <option value="">Anyone</option>
          <option value="me">Me</option>
          <option value="none">Nobody</option>
          {team.map((member) => (
            <option key={member.value} value={member.value}>
              {member.label}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="lead-source" className={labelClass}>
          Source
        </label>
        <Select id="lead-source" name="source" defaultValue={filters.source ?? ""}>
          <option value="">Any source</option>
          {LEAD_SOURCES.map((source) => (
            <option key={source} value={source}>
              {leadSourceLabels[source]}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="lead-priority" className={labelClass}>
          Priority
        </label>
        <Select id="lead-priority" name="priority" defaultValue={filters.priority ?? ""}>
          <option value="">Any priority</option>
          {LEAD_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {leadPriorityLabels[priority]}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="lead-from" className={labelClass}>
          Added from
        </label>
        <Input id="lead-from" name="from" type="date" defaultValue={filters.from} />
      </div>
      <div>
        <label htmlFor="lead-to" className={labelClass}>
          Added to
        </label>
        <Input id="lead-to" name="to" type="date" defaultValue={filters.to} />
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
