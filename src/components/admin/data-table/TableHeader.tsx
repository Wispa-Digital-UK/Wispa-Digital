"use client";

import { SortIndicator } from "@/components/admin/data-table/SortIndicator";
import { TH, THead } from "@/components/ui/table";
import { columnClasses, stickyActionsClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { TableHeaderProps } from "@/types/admin";

/** The header row: "No.", the drag handles' column, one cell per column (sortable ones are buttons), then Actions. */
export function TableHeader({ columns, hasActions, numbered, reorderable, sort, onSort }: TableHeaderProps) {
  return (
    <THead>
      <tr>
        {numbered ? <TH className="w-14">No.</TH> : null}
        {reorderable ? (
          <TH className="w-12 px-2">
            <span className="sr-only">Reorder</span>
          </TH>
        ) : null}
        {columns.map((column, index) => {
          const direction = sort?.column === index ? sort.direction : undefined;
          return (
            <TH key={column.key} className={columnClasses(column)} aria-sort={column.sortable ? (direction ?? "none") : undefined}>
              {column.sortable ? (
                <button
                  type="button"
                  onClick={() => onSort(index)}
                  className={cn(
                    "-mx-1.5 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 font-semibold uppercase transition-colors duration-150 hover:bg-ink-100 hover:text-ink-950",
                    direction && "text-ink-900",
                    column.align === "right" && "flex-row-reverse",
                  )}
                >
                  {column.header}
                  <SortIndicator direction={direction} />
                </button>
              ) : (
                column.header
              )}
            </TH>
          );
        })}
        {hasActions ? <TH className={cn("w-px text-center", stickyActionsClasses)}>Actions</TH> : null}
      </tr>
    </THead>
  );
}
