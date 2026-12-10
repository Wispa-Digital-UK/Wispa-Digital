import { memo } from "react";
import { DragHandle } from "@/components/admin/data-table/DragHandle";
import { TD, TR } from "@/components/ui/table";
import { columnClasses, stickyActionsClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { TableRowProps } from "@/types/admin";

/**
 * One row: its number, its drag handle (manually ordered lists), its server-rendered cells, then its actions
 * in the sticky last column. Memoised: a search, sort, toggle or drag re-renders only rows whose props changed.
 */
export const TableRow = memo(function TableRow({ row, columns, number, hasActions, reorder, dragging = false }: TableRowProps) {
  return (
    <TR className={cn(row.className, dragging && "[&>td]:bg-accent-50")} data-row-key={row.key} data-dragging={dragging ? "true" : undefined}>
      {number !== undefined ? <TD className="w-16 text-ink-500">{number}</TD> : null}
      {reorder ? (
        <TD className="w-14 px-3 text-center">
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
