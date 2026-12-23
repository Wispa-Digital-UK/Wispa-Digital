"use client";

import { Globe2 } from "lucide-react";
import { useTimeZone } from "@/hooks/useTimeZone";
import { zoneLabel } from "@/lib/dates";
import type { ClassNameProps } from "@/types/common";

/** The zone the portal shows times in, the viewer's own: "Europe/London (GMT)". */
export function TimeZoneNote({ className }: ClassNameProps) {
  const zone = useTimeZone();
  return (
    <span className={className} title="Every time in the portal is shown in your device's time zone.">
      <Globe2 className="size-4 text-teal-300" aria-hidden="true" />
      <span suppressHydrationWarning>
        Times in {zone.replace(/_/g, " ")} ({zoneLabel(new Date(), zone)})
      </span>
    </span>
  );
}
