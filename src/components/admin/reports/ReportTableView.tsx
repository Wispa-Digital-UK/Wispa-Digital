"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ReportCellView } from "@/components/admin/reports/ReportCellView";
import { compareCells } from "@/lib/report-sort";
import { cn } from "@/lib/utils";
import type { ReportTableViewProps } from "@/types/reports";

const stuck = ["sticky left-0 z-10 w-16 min-w-16", "sticky left-16 z-10 min-w-44 border-r border-line"];

/** A report table as in the Excel file. Its first columns can stay in view, and any column sorts. */
export function ReportTableView({ caption, table, sticky = 0, sortable = false }: ReportTableViewProps) {
  const [sort, setSort] = useState<{ column: number; down: boolean } | null>(null);
  const rows = sort ? table.rows.toSorted((a, b) => compareCells(a[sort.column], b[sort.column], sort.down)) : table.rows;
  return (
    <div className="relative overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-500" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full border-separate border-spacing-0 text-left text-[13px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {table.columns.map((column, index) => {
              const active = sort?.column === index;
              const Icon = !active ? ChevronsUpDown : sort.down ? ArrowDown : ArrowUp;
              return (
                <th
                  key={column.label}
                  scope="col"
                  aria-sort={active ? (sort.down ? "descending" : "ascending") : undefined}
                  className={cn("border-b border-line bg-paper px-3 py-2.5 align-bottom font-semibold text-ink-800", index < sticky && stuck[index], column.long ? "min-w-md" : "min-w-20")}
                >
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() => setSort({ column: index, down: active ? !sort.down : column.kind !== "text" && index > 0 })}
                      className="inline-flex items-center gap-1 rounded text-left hover:text-ink-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
                    >
                      {column.label}
                      <Icon className={cn("size-3 shrink-0", active ? "text-accent-600" : "text-ink-400")} aria-hidden="true" />
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, at) => (
            <tr key={at}>
              {row.map((value, index) => {
                const Cell = index === (sticky ? 1 : 0) ? "th" : "td";
                return (
                  <Cell
                    key={table.columns[index].label}
                    scope={Cell === "th" ? "row" : undefined}
                    className={cn(
                      "border-b border-line px-3 py-2.5 align-top font-normal whitespace-pre-line text-ink-800",
                      index < sticky && `${stuck[index]} bg-card font-medium text-ink-950`,
                      table.columns[index].kind !== "text" && "tabular-nums",
                    )}
                  >
                    {table.links && index === 1 ? (
                      <Link href={table.links[table.rows.indexOf(row)]} className="underline decoration-ink-950/20 underline-offset-4 hover:decoration-ink-950">
                        {value}
                      </Link>
                    ) : (
                      <ReportCellView value={value} kind={table.columns[index].kind} />
                    )}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
