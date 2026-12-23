"use client";

import { useTimeZone } from "@/hooks/useTimeZone";
import { dayLabel, sameDay } from "@/lib/dates";
import type { MessageDayDividerProps } from "@/types/portal";

/** "Today", "Yesterday" or the date, between two rules, above the first message of each day in the viewer's zone. */
export function MessageDayDivider({ value, previous }: MessageDayDividerProps) {
  const zone = useTimeZone();
  if (previous && sameDay(previous, value, zone)) return null;
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="h-px flex-1 bg-linear-to-r from-transparent to-line" aria-hidden="true" />
      {/* "Today" counts from the clock, which moves between the server's render and hydration. */}
      <span className="rounded-full bg-ink-100 px-3 py-1 text-[11px] font-semibold tracking-wide text-ink-600 ring-1 ring-line" suppressHydrationWarning>
        {dayLabel(value, new Date(), zone)}
      </span>
      <span className="h-px flex-1 bg-linear-to-l from-transparent to-line" aria-hidden="true" />
    </div>
  );
}
