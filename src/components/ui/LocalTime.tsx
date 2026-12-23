"use client";

import { useTimeZone } from "@/hooks/useTimeZone";
import { formatInZone, formatWithZone, timeAgo } from "@/lib/dates";
import type { LocalTimeProps } from "@/types/ui";

/**
 * A stored time shown in the viewer's own time zone: "30 Dec 2026, 12:00", with the zone's name when `withZone`
 * ("(PKT)", which meeting times always use), or "5 minutes ago" as `relative`. Hovering shows the full date and zone.
 */
export function LocalTime({ value, format = "dateTime", withZone = false, className }: LocalTimeProps) {
  const zone = useTimeZone();
  const date = value ? new Date(value) : null;
  if (!value || !date || Number.isNaN(date.getTime())) return <span className={className}>—</span>;
  const iso = date.toISOString();
  const text = format === "relative" ? timeAgo(value, undefined, zone) : withZone ? formatWithZone(value, format, zone) : formatInZone(value, format, zone);
  return (
    // "relative" counts from the clock, which moves between the server's render and hydration.
    <time dateTime={iso} title={formatWithZone(value, "weekdayDateTime", zone)} className={className} suppressHydrationWarning>
      {text}
    </time>
  );
}
