"use client";

import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/utils";
import type { LiveClockProps } from "@/types/admin";

const time = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** The viewer's local time and date. Empty until hydrated, so the server's timezone never shows. */
export function LiveClock({ className, tone = "light" }: LiveClockProps) {
  const now = useNow();
  const date = now ? new Date(now) : null;
  return (
    <time
      dateTime={date?.toISOString()}
      suppressHydrationWarning
      className={cn("inline-flex min-w-[9.5rem] items-baseline gap-2 tabular-nums", className)}
    >
      <span className={cn("text-[15px] font-semibold", tone === "light" ? "text-ink-950" : "text-white")}>
        {date ? time.format(date).replace(/\s/g, " ").toUpperCase() : "\u00a0"}
      </span>
      <span className={cn("text-xs", tone === "light" ? "text-ink-500" : "text-white/60")}>{date ? day.format(date) : ""}</span>
    </time>
  );
}
