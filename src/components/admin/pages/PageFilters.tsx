"use client";

import { TableSearch } from "@/components/admin/data-table/TableSearch";
import { Select } from "@/components/ui/Select";
import { isPageFilter, pageFilterOptions } from "@/lib/page-filters";
import type { PageFiltersProps } from "@/types/admin";

/** Search box and state filter above the Pages list. */
export function PageFilters({ query, onQueryChange, filter, onFilterChange }: PageFiltersProps) {
  return (
    <div role="search" className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <TableSearch
        value={query}
        onChange={onQueryChange}
        placeholder="Search pages…"
        label="Search pages"
        className="sm:w-auto sm:flex-1 [&_input]:h-11 [&_input]:rounded-xl [&_input]:bg-card"
      />
      <Select
        aria-label="Filter pages"
        value={filter}
        onChange={(event) => {
          if (isPageFilter(event.target.value)) onFilterChange(event.target.value);
        }}
        className="sm:w-56 [&_select]:h-11 [&_select]:rounded-xl [&_select]:font-medium"
      >
        {pageFilterOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
