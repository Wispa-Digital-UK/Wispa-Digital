import { CalendarClock } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { deadlineStatus } from "@/lib/hiring";
import { cn } from "@/lib/utils";
import type { JobDeadlineProps } from "@/types/hiring";

const tones = {
  none: "text-ink-400",
  upcoming: "text-ink-500",
  soon: "text-amber-700 dark:text-amber-300",
  today: "text-amber-700 dark:text-amber-300",
  passed: "text-danger-700",
};

/**
 * A job's application deadline: the date, and how close it is. The warning colours only matter while the job is
 * open; for any other job the date is just a fact.
 */
export function JobDeadline({ closesAt, today, status }: JobDeadlineProps) {
  const deadline = deadlineStatus(closesAt, today);
  const live = status === "open";
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-[13px] font-medium text-ink-900 tabular-nums">{closesAt ? formatDate(closesAt) : "None"}</span>
      <span className={cn("inline-flex items-center gap-1 text-xs", live ? tones[deadline.state] : "text-ink-400")}>
        {live && (deadline.state === "soon" || deadline.state === "today" || deadline.state === "passed") ? (
          <CalendarClock className="size-3" aria-hidden="true" />
        ) : null}
        {live && deadline.state === "passed" ? "Passed, hidden from Careers" : deadline.label}
      </span>
    </span>
  );
}
