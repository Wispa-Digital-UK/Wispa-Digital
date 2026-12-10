import { ChevronRight } from "lucide-react";
import { initials } from "@/lib/text";
import { dashboardRowColumns } from "@/lib/ui-classes";
import type { ExpandableRowProps } from "@/types/admin";

/**
 * A dashboard row that opens in place to show more, with no JavaScript (<details>). The row under
 * the pointer, and an open row, lift out in the accent teal; the extra detail sits in a white panel below it.
 */
export function ExpandableRow({ name, subtitle, middle, end, children }: ExpandableRowProps) {
  return (
    <details className="group/row rounded-2xl bg-card shadow-soft ring-1 ring-line ring-inset open:shadow-raised">
      <summary
        className={`group grid cursor-pointer list-none items-center gap-4 rounded-2xl px-4 py-3 transition-[background-color,scale,box-shadow] duration-200 hover:scale-[1.012] hover:bg-accent-400 hover:shadow-glow focus-visible:scale-[1.012] focus-visible:bg-accent-400 group-open/row:bg-accent-400 [&::-webkit-details-marker]:hidden ${dashboardRowColumns}`}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-accent-100 to-sun-100 text-xs font-semibold text-accent-800" aria-hidden="true">
            {initials(name) || "?"}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-ink-950 group-hover:text-on-accent group-focus-visible:text-on-accent group-open/row:text-on-accent">{name}</span>
            <span className="block truncate text-xs text-ink-500 group-hover:text-on-accent/70 group-focus-visible:text-on-accent/70 group-open/row:text-on-accent/70">{subtitle}</span>
          </span>
        </span>
        <span className="hidden truncate text-[13px] text-ink-700 group-hover:text-on-accent/85 group-focus-visible:text-on-accent/85 group-open/row:text-on-accent/85 sm:block">{middle}</span>
        <span className="hidden text-[13px] text-ink-600 tabular-nums group-hover:text-on-accent/85 group-focus-visible:text-on-accent/85 group-open/row:text-on-accent/85 sm:block">{end}</span>
        <span
          className="grid size-8 place-items-center rounded-lg text-ink-400 transition-[color,background-color,rotate] duration-200 group-hover:bg-on-accent/10 group-hover:text-on-accent group-focus-visible:text-on-accent group-open/row:rotate-90 group-open/row:text-on-accent"
          aria-hidden="true"
        >
          <ChevronRight className="size-4" />
        </span>
      </summary>
      <div className="animate-fade-in px-4 pt-3 pb-4 sm:pl-[68px]">{children}</div>
    </details>
  );
}
