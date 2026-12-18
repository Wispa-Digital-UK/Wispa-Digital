import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { rangeDays } from "@/config/analytics";
import { analyticsHref } from "@/lib/analytics";
import { buttonClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { RangePickerProps } from "@/types/analytics";

const presets = Object.keys(rangeDays) as (keyof typeof rangeDays)[];

/** Last 7, 30 or 90 days, or two dates of your own. It all lives in the address, so a report can be shared. */
export function RangePicker({ range, tab }: RangePickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      <nav aria-label="Date range" className="inline-flex gap-0.5 rounded-lg bg-ink-100 p-0.5">
        {presets.map((key) => (
          <Link
            key={key}
            href={analyticsHref(tab, { ...range, key })}
            aria-current={range.key === key ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center rounded-md px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
              range.key === key ? "bg-card text-ink-950 shadow-[0_1px_2px_rgb(10_15_29/0.08),0_0_0_1px_rgb(10_15_29/0.04)]" : "text-ink-500 hover:text-ink-900",
            )}
          >
            {key.replace("d", " days")}
          </Link>
        ))}
      </nav>
      <form action="/admin/analytics" className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="tab" value={tab} />
        <input type="hidden" name="range" value="custom" />
        <Input type="date" name="from" defaultValue={range.from} aria-label="From" className="h-9 w-40" required />
        <span className="text-sm text-ink-500" aria-hidden="true">
          to
        </span>
        <Input type="date" name="to" defaultValue={range.to} aria-label="To" className="h-9 w-40" required />
        <button type="submit" className={buttonClasses(range.key === "custom" ? "primary" : "secondary", "md")}>
          Apply
        </button>
      </form>
    </div>
  );
}
