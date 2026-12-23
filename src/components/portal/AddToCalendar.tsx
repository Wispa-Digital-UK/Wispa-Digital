import { CalendarPlus, ChevronDown } from "lucide-react";
import { googleCalendarLink } from "@/lib/calendar";
import { buttonClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { AddToCalendarProps } from "@/types/portal";

const option = "flex min-h-10 items-center rounded-lg px-3 text-[13px] font-medium text-ink-700 hover:bg-paper hover:text-ink-950";

/** Puts a meeting in the client's own calendar: Google Calendar in a new tab, or an .ics file for Apple Calendar and Outlook. */
export function AddToCalendar({ meeting }: AddToCalendarProps) {
  return (
    <details className="group relative">
      <summary className={cn(buttonClasses("secondary"), "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
        <CalendarPlus aria-hidden="true" /> Add to calendar
        <ChevronDown className="transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="absolute left-0 z-20 mt-2 w-60 rounded-xl border border-line bg-card p-1.5 shadow-soft sm:right-0 sm:left-auto">
        <a href={googleCalendarLink(meeting)} target="_blank" rel="noreferrer" className={option}>
          Google Calendar
        </a>
        <a href={`/portal/meetings/${meeting.id}/calendar`} className={option}>
          Apple Calendar or Outlook (.ics)
        </a>
      </div>
    </details>
  );
}
