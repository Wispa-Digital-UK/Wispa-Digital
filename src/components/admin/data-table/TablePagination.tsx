"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";
import { pageCount, pageItems, pageRange } from "@/lib/pagination";
import { pageItemClasses, pageSummaryClasses } from "@/lib/ui-classes";
import type { TablePaginationProps } from "@/types/admin";

/** Pager for lists paged in the browser: numbered pages, previous/next and a page-size picker. */
export function TablePagination({ page, pageSize, total, pageSizes, onPageChange, onPageSizeChange }: TablePaginationProps) {
  const sizeId = useId();
  const pages = pageCount(total, pageSize);
  const { from, to } = pageRange(page, pageSize, total);

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
      <p className={pageSummaryClasses}>
        Showing <span className="font-medium text-ink-800">{from}–{to}</span> of <span className="font-medium text-ink-800">{total}</span>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <ul className="flex items-center gap-1">
          <li>
            <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page" className={pageItemClasses()}>
              <ChevronLeft aria-hidden="true" />
            </button>
          </li>
          {pageItems(page, pages).map((item, index) => (
            <li key={item === "gap" ? `gap-${index}` : item}>
              {item === "gap" ? (
                <span aria-hidden="true" className="inline-grid h-8 min-w-8 place-items-center text-ink-400">
                  …
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  className={pageItemClasses(item === page)}
                >
                  {item}
                </button>
              )}
            </li>
          ))}
          <li>
            <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pages} aria-label="Next page" className={pageItemClasses()}>
              <ChevronRight aria-hidden="true" />
            </button>
          </li>
        </ul>
        <label htmlFor={sizeId} className="sr-only">
          Rows per page
        </label>
        <select
          id={sizeId}
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          className="h-8 cursor-pointer rounded-lg border border-line bg-card pr-8 pl-3 text-[13px] font-medium text-ink-800 shadow-xs transition-colors duration-150 hover:border-ink-300 focus:border-accent-500 focus:ring-3 focus:ring-accent-500/15 focus:outline-none"
        >
          {pageSizes.map((size) => (
            <option key={size} value={size}>
              {size} / page
            </option>
          ))}
        </select>
      </div>
    </nav>
  );
}
