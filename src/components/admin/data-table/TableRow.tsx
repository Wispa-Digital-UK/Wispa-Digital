import { memo } from "react";
import { DragHandle } from "@/components/admin/data-table/DragHandle";
import { TD, TR } from "@/components/ui/table";
import { columnClasses, stickyActionsClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { TableRowProps } from "@/types/admin";

/**
 * One row: its number, its drag handle (manually ordered lists), its server-rendered cells, then its actions
 * in the sticky last column. Memoised: a search, sort, toggle or drag re-renders only rows whose props changed.
 *
 * The dragged row lifts above the others; while a drag runs (`data-sorting` on the <tbody>) the other rows
 * glide aside instead of jumping.
 */
export const TableRow = memo(function TableRow({ row, columns, number, hasActions, reorder, dragging = false }: TableRowProps) {
  return (
    <TR
      className={cn(
        row.className,
        dragging
          ? "relative z-10 bg-card shadow-[0_0_0_1px_var(--color-accent-500),0_18px_40px_-12px_rgb(0_0_0/0.45)] hover:bg-card [&>td]:border-transparent [&>td]:bg-accent-50"
          : "group-data-sorting/body:transition-[transform,background-color] group-data-sorting/body:duration-200 group-data-sorting/body:ease-[cubic-bezier(0.2,0,0,1)]",
      )}
      data-row-key={row.key}
      data-dragging={dragging ? "true" : undefined}
    >
      {number !== undefined ? <TD className="w-14 text-xs font-medium text-ink-400">{String(number).padStart(2, "0")}</TD> : null}
      {reorder ? (
        <TD className="w-12 px-2 text-center">
          <DragHandle
            label={row.reorder?.label ?? ""}
            active={dragging}
            locked={reorder.locked}
            describedBy={reorder.describedBy}
            onPointerDown={(event) => reorder.onDragStart(event, row.key)}
            onMove={(delta) => reorder.onMove(row.key, delta)}
          />
        </TD>
      ) : null}
      {columns.map((column, index) => (
        <TD key={column.key} className={cn(columnClasses(column), column.cellClassName)}>
          {row.cells[index]}
        </TD>
      ))}
      {/* No text alignment or wrapping classes on this cell: the row's dialogs render inside it and would inherit them. */}
      {hasActions ? (
        <TD
          className={cn(
            "w-px bg-card transition-colors duration-150 group-hover/row:bg-ink-50",
            dragging && "bg-accent-50 group-hover/row:bg-accent-50",
            stickyActionsClasses,
          )}
        >
          {row.actions}
        </TD>
      ) : null}
    </TR>
  );
});
