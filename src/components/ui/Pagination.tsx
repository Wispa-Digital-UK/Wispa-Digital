import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { pageCount, pageItems, pageRange } from "@/lib/pagination";
import { pageItemClasses, pageSummaryClasses } from "@/lib/ui-classes";
import type { PaginationProps } from "@/types/ui";

/** Numbered pager for lists paged on the server; every page is a link, so the state lives in the URL. */
export function Pagination({ page, pageSize, total, hrefFor }: PaginationProps) {
  const pages = pageCount(total, pageSize);
  if (pages <= 1) return null;
  const { from, to } = pageRange(page, pageSize, total);

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
      <p className={pageSummaryClasses}>
        Showing <span className="font-medium text-ink-800">{from}–{to}</span> of <span className="font-medium text-ink-800">{total}</span>
      </p>
      <ul className="flex items-center gap-1">
        <li>
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} rel="prev" aria-label="Previous page" className={pageItemClasses()}>
              <ChevronLeft aria-hidden="true" />
            </Link>
          ) : (
            <span aria-disabled="true" aria-label="Previous page" role="link" className={pageItemClasses()}>
              <ChevronLeft aria-hidden="true" />
            </span>
          )}
        </li>
        {pageItems(page, pages).map((item, index) => (
          <li key={item === "gap" ? `gap-${index}` : item}>
            {item === "gap" ? (
              <span aria-hidden="true" className="inline-grid h-8 min-w-8 place-items-center text-ink-400">
                …
              </span>
            ) : (
              <Link
                href={hrefFor(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={pageItemClasses(item === page)}
              >
                {item}
              </Link>
            )}
          </li>
        ))}
        <li>
          {page < pages ? (
            <Link href={hrefFor(page + 1)} rel="next" aria-label="Next page" className={pageItemClasses()}>
              <ChevronRight aria-hidden="true" />
            </Link>
          ) : (
            <span aria-disabled="true" aria-label="Next page" role="link" className={pageItemClasses()}>
              <ChevronRight aria-hidden="true" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
