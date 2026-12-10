import { TableSearch } from "@/components/admin/data-table/TableSearch";
import type { TableToolbarProps } from "@/types/admin";

/** The bar above a table: its title and row count on the left, the search box on the right. */
export function TableToolbar({ title, count, search, note, error }: TableToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="flex flex-wrap items-center gap-2 text-base leading-6 font-semibold text-ink-950">
          {title}{" "}
          <span className="inline-flex h-6 items-center rounded-full bg-ink-100 px-2.5 text-xs font-semibold text-ink-700 tabular-nums">{count}</span>
        </h2>
        {note ? (
          <p className="mt-0.5 text-xs text-ink-500" role="status">
            {note}
          </p>
        ) : null}
        {error ? (
          <p className="mt-0.5 text-xs font-medium text-danger-600" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      {search ? <TableSearch {...search} /> : null}
    </div>
  );
}
