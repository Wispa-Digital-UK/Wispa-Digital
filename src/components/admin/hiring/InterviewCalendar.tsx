import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { formatInZone, todayIn } from "@/lib/dates";
import { interviewHref } from "@/lib/hiring-links";
import { cn } from "@/lib/utils";
import type { InterviewCalendarProps } from "@/types/hiring";

const tone: Record<string, string> = {
  scheduled: "bg-amber-400/10 ring-amber-400/30 hover:bg-amber-400/20",
  rescheduled: "bg-amber-400/10 ring-amber-500/40 hover:bg-amber-400/20",
  completed: "bg-emerald-400/10 ring-emerald-400/30 hover:bg-emerald-400/20",
  no_show: "bg-rose-400/10 ring-rose-400/30 hover:bg-rose-400/20",
  cancelled: "bg-ink-950/[0.03] text-ink-400 line-through ring-ink-950/10 hover:bg-ink-950/[0.06]",
};

/**
 * A week of interviews, Monday to Sunday, in London time like the rest of the admin (each interview's own zone is
 * on its page). Previous and next weeks are links, so every week has its own address.
 */
export function InterviewCalendar({ week, previousHref, nextHref, todayHref }: InterviewCalendarProps) {
  const today = todayIn(DEFAULT_TIME_ZONE);
  const first = week.days[0]?.day ?? week.start;
  const last = week.days.at(-1)?.day ?? week.start;
  return (
    <section aria-label="Interview calendar" className="flush-card">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="text-[15px] font-semibold text-ink-950">
          {formatInZone(`${first}T12:00:00Z`, "shortDate", "UTC")} – {formatInZone(`${last}T12:00:00Z`, "date", "UTC")}
          <span className="ml-2 text-xs font-normal text-ink-500">London time</span>
        </h2>
        <nav aria-label="Weeks" className="flex items-center gap-1">
          <Link href={previousHref} className="grid size-9 place-items-center rounded-lg text-ink-600 ring-1 ring-line ring-inset hover:bg-ink-950/[0.04]" aria-label="Previous week">
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Link>
          <Link href={todayHref} className="inline-flex h-9 items-center rounded-lg px-3 text-[13px] font-medium text-ink-700 ring-1 ring-line ring-inset hover:bg-ink-950/[0.04]">
            This week
          </Link>
          <Link href={nextHref} className="grid size-9 place-items-center rounded-lg text-ink-600 ring-1 ring-line ring-inset hover:bg-ink-950/[0.04]" aria-label="Next week">
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </nav>
      </header>
      <ol className="grid divide-y divide-line md:grid-cols-7 md:divide-x md:divide-y-0">
        {week.days.map(({ day, interviews }) => (
          <li key={day} className={cn("min-h-32 p-3 md:min-h-72", day === today && "bg-accent-500/[0.04]")}>
            <p className={cn("mb-2 text-xs font-medium", day === today ? "text-accent-700" : "text-ink-500")}>
              {formatInZone(`${day}T12:00:00Z`, "weekdayShortDate", "UTC")}
              {day === today ? <span className="sr-only"> (today)</span> : null}
            </p>
            {interviews.length ? (
              <ul className="grid gap-1.5">
                {interviews.map((interview) => (
                  <li key={interview.id}>
                    <Link href={interviewHref(interview.id)} className={cn("block rounded-lg px-2 py-1.5 text-xs ring-1 ring-inset transition-colors", tone[interview.status])}>
                      <span className="block font-semibold text-ink-900">{formatInZone(interview.startsAt, "time", DEFAULT_TIME_ZONE)}</span>
                      <span className="block truncate text-ink-800">{interview.candidateName}</span>
                      <span className="block truncate text-ink-500">
                        {interview.title} · R{interview.round}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-ink-400 md:sr-only">No interviews</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
