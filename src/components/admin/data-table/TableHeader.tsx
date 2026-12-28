"use client";

import Link from "next/link";
import { SortIndicator } from "@/components/admin/data-table/SortIndicator";
import { TH, THead } from "@/components/ui/table";
import { columnClasses, stickyActionsClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { TableHeaderProps } from "@/types/admin";

const sortClass = "-mx-1.5 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 font-semibold uppercase transition-colors duration-150 hover:bg-ink-100 hover:text-ink-950";

/** The header row: "No.", the drag handles' column, one cell per column (sortable ones are buttons, or links when the server sorts), then Actions. */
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
          // Sorting this page by another column takes over from the server's order.
          const direction = sort ? (sort.column === index ? sort.direction : undefined) : column.serverSort?.direction;
          return (
            <TH key={column.key} className={columnClasses(column)} aria-sort={column.sortable || column.serverSort ? (direction ?? "none") : undefined}>
              {column.serverSort ? (
                <Link href={column.serverSort.href} scroll={false} className={cn(sortClass, direction && "text-ink-900")}>
                  {column.header}
                  <SortIndicator direction={direction} />
                </Link>
              ) : column.sortable ? (
                <button
                  type="button"
                  onClick={() => onSort(index)}
                  className={cn(sortClass, direction && "text-ink-900", column.align === "right" && "flex-row-reverse")}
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
