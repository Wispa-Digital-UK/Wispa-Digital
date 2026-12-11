"use client";

import { useId, useMemo, useRef, useState } from "react";
import { TableHeader } from "@/components/admin/data-table/TableHeader";
import { TablePagination } from "@/components/admin/data-table/TablePagination";
import { TableRow } from "@/components/admin/data-table/TableRow";
import { TableToolbar } from "@/components/admin/data-table/TableToolbar";
import { Table, TD, TR } from "@/components/ui/table";
import { useOverflowRight } from "@/hooks/useOverflowRight";
import { useRowReorder } from "@/hooks/useRowReorder";
import { pageCount } from "@/lib/pagination";
import type { DataTableViewProps, SortValue, TableRowData, TableRowReorder, TableSort } from "@/types/admin";

const PAGE_SIZES = [10, 20, 50, 100] as const;

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** Ascending order of two sort values; empty values always go last. */
function compareValues(a: SortValue, b: SortValue): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return collator.compare(String(a), String(b));
}

function sortRows(rows: TableRowData[], sort: TableSort): TableRowData[] {
  const sign = sort.direction === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a.sortValues[sort.column];
    const y = b.sortValues[sort.column];
    // Empty values stay last in both directions.
    if (x === null || y === null) return compareValues(x, y);
    return sign * compareValues(x, y);
  });
}

/**
 * The interactive half of DataTable: search, sorting, paging and drag-and-drop ordering over rows the
 * server already rendered. State survives `router.refresh()` (after a toggle, move or delete), so the view doesn't jump.
 */
export function DataTableView({
  caption,
  title,
  columns,
  rows,
  hasActions,
  searchable,
  numbered,
  reorderable,
  serverPage,
  pageSize,
  filters,
  empty,
  footer,
}: DataTableViewProps) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<TableSort | null>(null);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState<number>(pageSize || PAGE_SIZES[1]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const overflowRight = useOverflowRight(scrollRef, rows.length > 0);
  const hintId = useId();

  const needle = query.trim().toLowerCase();
  const paged = pageSize !== false && !serverPage;
  // Rows can only be moved while the list shows its own order.
  const reorderLocked = Boolean(needle) || sort !== null;
  const { rows: ordered, dragKey, bodyRef, startDrag, moveBy, announcement, error } = useRowReorder(rows, {
    locked: reorderLocked,
    // A row moved past the page's edge from the keyboard: follow it to its new page.
    onMoved: (position) => {
      if (paged) setPage(Math.floor(position / size) + 1);
    },
  });
  // One object for every row's drag handle, kept while nothing in it changes, so rows can skip re-rendering.
  const rowReorder = useMemo<TableRowReorder | undefined>(
    () => (reorderable ? { locked: reorderLocked, describedBy: hintId, onDragStart: startDrag, onMove: moveBy } : undefined),
    [reorderable, reorderLocked, hintId, startDrag, moveBy],
  );

  const visible = useMemo(() => {
    const matched = needle ? ordered.filter((row) => row.searchText.includes(needle)) : ordered;
    return sort ? sortRows(matched, sort) : matched;
  }, [ordered, needle, sort]);

  const pages = paged ? pageCount(visible.length, size) : 1;
  const current = Math.min(page, pages);
  const shown = paged ? visible.slice((current - 1) * size, current * size) : visible;
  const firstNumber = (serverPage?.offset ?? 0) + (paged ? (current - 1) * size : 0) + 1;

  const total = serverPage?.total ?? rows.length;
  // "45", or "20 / 45" when only some rows are on screen (one server page, or a search).
  const count = visible.length === total ? String(total) : `${visible.length} / ${total}`;

  const changeQuery = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  // Ascending, then descending, then back to the list's own order.
  const changeSort = (column: number) => {
    setSort((previous) => {
      if (previous?.column !== column) return { column, direction: "ascending" };
      return previous.direction === "ascending" ? { column, direction: "descending" } : null;
    });
    setPage(1);
  };

  const showSearch = searchable && rows.length > 0;

  return (
    <>
      {title !== undefined || showSearch ? (
        <TableToolbar
          title={title}
          count={count}
          note={reorderable && reorderLocked ? "Reordering is paused while a search or sort is active." : undefined}
          error={error ?? undefined}
          reorderable={reorderable && !reorderLocked}
          search={
            showSearch
              ? {
                  value: query,
                  onChange: changeQuery,
                  placeholder: serverPage ? "Search (current page)" : "Search",
                  label: `Search ${caption.toLowerCase()}`,
                }
              : undefined
          }
        />
      ) : null}
      {filters}
      {rows.length === 0 ? (
        empty
      ) : (
        <>
          <Table wrapperRef={scrollRef} className="group/table" data-overflow={overflowRight ? "true" : undefined}>
            <caption className="sr-only">{caption}</caption>
            <TableHeader columns={columns} hasActions={hasActions} numbered={numbered} reorderable={reorderable} sort={sort} onSort={changeSort} />
            <tbody ref={bodyRef} className="group/body">
              {shown.map((row, index) => (
                <TableRow
                  key={row.key}
                  row={row}
                  columns={columns}
                  number={numbered ? firstNumber + index : undefined}
                  hasActions={hasActions}
                  reorder={rowReorder}
                  dragging={dragKey === row.key}
                />
              ))}
              {shown.length === 0 ? (
                <TR>
                  <TD
                    colSpan={columns.length + (numbered ? 1 : 0) + (reorderable ? 1 : 0) + (hasActions ? 1 : 0)}
                    className="py-10 text-center text-sm text-ink-500"
                  >
                    No results for “{query.trim()}”.{" "}
                    <button type="button" onClick={() => changeQuery("")} className="font-medium text-accent-700 hover:underline">
                      Clear search
                    </button>
                  </TD>
                </TR>
              ) : null}
            </tbody>
          </Table>
          {reorderable ? (
            <>
              <p id={hintId} hidden>
                Drag to change the order, or press the up and down arrow keys.
              </p>
              <p className="sr-only" role="status">
                {announcement}
              </p>
            </>
          ) : null}
          {paged && visible.length > 0 ? (
            <TablePagination
              page={current}
              pageSize={size}
              total={visible.length}
              pageSizes={PAGE_SIZES}
              onPageChange={setPage}
              onPageSizeChange={(next) => {
                setSize(next);
                setPage(1);
              }}
            />
          ) : null}
          {footer}
        </>
      )}
    </>
  );
}
