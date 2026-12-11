import { GripVertical } from "lucide-react";
import { TableSearch } from "@/components/admin/data-table/TableSearch";
import type { TableToolbarProps } from "@/types/admin";

/** The bar above a table: its title, row count and a short hint on the left, the search box on the right. */
export function TableToolbar({ title, count, search, note, error, reorderable = false }: TableToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="flex flex-wrap items-center gap-2.5 text-base leading-6 font-semibold text-ink-950">
          {title}{" "}
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-accent-50 px-2 text-xs font-semibold text-accent-700 tabular-nums ring-1 ring-accent-600/15 ring-inset">
            {count}
          </span>
        </h2>
        {error ? (
          <p className="mt-1 text-xs font-medium text-danger-600" role="alert">
            {error}
          </p>
        ) : note ? (
          <p className="mt-1 text-xs text-ink-500" role="status">
            {note}
          </p>
        ) : reorderable ? (
          <p className="mt-1 flex items-center gap-1 text-xs text-ink-500">
            <GripVertical className="size-3.5 text-ink-400" aria-hidden="true" />
            Drag a row by its handle to change the order.
          </p>
        ) : null}
      </div>
      {search ? <TableSearch {...search} /> : null}
    </div>
  );
}
