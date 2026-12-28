import { Fragment } from "react";
import { DataTableView } from "@/components/admin/data-table/DataTableView";
import type { DataTableProps, SortValue, TableColumnMeta, TableRowData } from "@/types/admin";

const toSortValue = (value: string | number | Date | null | undefined): SortValue =>
  value instanceof Date ? value.getTime() : (value ?? null);

/**
 * The admin's list table, driven by a column config: each page says what its columns show and which
 * actions a row has, and every list gets the same toolbar, header, rows, paging and responsive behaviour.
 *
 * A server component: cells are rendered here (so they can read server data and bind Server Actions),
 * then handed to DataTableView, which adds search, sorting, paging and drag-and-drop ordering in the browser.
 */
export function DataTable<T>({
  caption,
  title,
  columns,
  rows,
  rowKey,
  actions,
  rowClassName,
  searchText,
  reorder,
  numbered = true,
  serverPage,
  pageSize = 20,
  filters,
  empty,
  footer,
}: DataTableProps<T>) {
  const meta: TableColumnMeta[] = columns.map(({ key, header, align, className, hideBelow, cellClassName, sortValue, serverSort }) => ({
    key,
    header,
    align,
    className,
    hideBelow,
    cellClassName,
    serverSort,
    sortable: Boolean(sortValue),
  }));

  const prepared: TableRowData[] = rows.map((row, index) => ({
    key: rowKey(row),
    // Keyed, because React checks keys on arrays of elements as it sends them to the browser.
    cells: columns.map((column) => <Fragment key={column.key}>{column.cell(row, index)}</Fragment>),
    actions: actions ? actions(row, index) : null,
    sortValues: columns.map((column) => (column.sortValue ? toSortValue(column.sortValue(row)) : null)),
    searchText: searchText ? searchText(row).toLowerCase() : "",
    className: rowClassName?.(row),
    reorder: reorder?.(row),
  }));

  return (
    <DataTableView
      caption={caption}
      title={title}
      columns={meta}
      rows={prepared}
      hasActions={Boolean(actions)}
      searchable={Boolean(searchText)}
      numbered={numbered}
      reorderable={Boolean(reorder)}
      serverPage={serverPage}
      pageSize={pageSize}
      filters={filters}
      empty={empty}
      footer={footer}
    />
  );
}
