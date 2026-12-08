import Link from "next/link";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  /** Builds the href for a page number, keeping other filters. */
  hrefFor: (page: number) => string;
}

export function Pagination({ page, pageSize, total, hrefFor }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const linkClass = "rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[13px] font-medium text-ink-800 hover:bg-ink-50";

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-ink-100 px-4 py-3">
      <p className="text-[13px] text-ink-500">
        {from}–{to} of {total}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={linkClass} rel="prev">
            Previous
          </Link>
        ) : (
          <span className={cn(linkClass, "pointer-events-none opacity-40")} aria-disabled="true">
            Previous
          </span>
        )}
        {page < pages ? (
          <Link href={hrefFor(page + 1)} className={linkClass} rel="next">
            Next
          </Link>
        ) : (
          <span className={cn(linkClass, "pointer-events-none opacity-40")} aria-disabled="true">
            Next
          </span>
        )}
      </div>
    </nav>
  );
}
