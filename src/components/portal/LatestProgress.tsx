import { CalendarClock, CheckCircle2, CircleDot, Hourglass } from "lucide-react";
import Link from "next/link";
import { ProgressSection } from "@/components/portal/ProgressSection";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalTime } from "@/components/ui/LocalTime";
import { RECENT_PROGRESS_DAYS } from "@/config/projects";
import { formatDate } from "@/lib/dates";
import type { LatestProgressProps } from "@/types/portal";

/**
 * The top of a client's project page, and where a progress update takes them: what we finished lately (with what
 * each step covered), the next step, what waits for their review and the next meetings. The digest email says the same.
 */
export function LatestProgress({ latest }: LatestProgressProps) {
  const { done, next, awaitingYou, meetings } = latest;
  const quiet = !done.length && !next && !awaitingYou.length && !meetings.length;
  return (
    <Card>
      <CardHeader title="Latest progress" description={`What we finished in the last ${RECENT_PROGRESS_DAYS} days, and what comes next.`} />
      {quiet ? (
        <EmptyState title="Nothing new yet" description="Finished steps and what's coming next will show here as the project moves." />
      ) : (
        <div className="grid gap-x-8 gap-y-6 px-5 py-5 sm:grid-cols-2">
          {done.length ? (
            <ProgressSection icon={CheckCircle2} tone="text-success-600" title="Finished lately">
              {done.map((step) => (
                <li key={step.id}>
                  <p className="text-[14px] font-medium text-ink-950">{step.title}</p>
                  {step.description ? <p className="mt-0.5 text-[13px] leading-5 whitespace-pre-line text-ink-600">{step.description}</p> : null}
                  <p className="mt-0.5 text-xs text-ink-500">
                    Done <LocalTime value={step.completedAt} format="date" />
                  </p>
                </li>
              ))}
            </ProgressSection>
          ) : null}
          {next ? (
            <ProgressSection icon={CircleDot} tone="text-accent-600" title="Up next">
              <li>
                <p className="text-[14px] font-medium text-ink-950">{next.title}</p>
                {next.description ? <p className="mt-0.5 text-[13px] leading-5 whitespace-pre-line text-ink-600">{next.description}</p> : null}
                <p className="mt-0.5 text-xs text-ink-500">{next.dueDate ? `Due ${formatDate(next.dueDate)}` : "Date to be agreed"}</p>
              </li>
            </ProgressSection>
          ) : null}
          {awaitingYou.length ? (
            <ProgressSection icon={Hourglass} tone="text-warning-600" title="Waiting for you">
              {awaitingYou.map((deliverable) => (
                <li key={deliverable.id}>
                  <p className="text-[14px] font-medium text-ink-950">{deliverable.title}</p>
                  <p className="mt-0.5 text-xs text-ink-500">Ready for your review in Deliverables below</p>
                </li>
              ))}
            </ProgressSection>
          ) : null}
          {meetings.length ? (
            <ProgressSection icon={CalendarClock} tone="text-accent-600" title="Coming up">
              {meetings.map((meeting) => (
                <li key={meeting.id}>
                  <Link href="/portal/meetings" className="text-[14px] font-medium text-ink-950 underline-offset-3 hover:underline">
                    {meeting.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-ink-500">
                    <LocalTime value={meeting.startsAt} format="weekdayDateTime" withZone />
                  </p>
                </li>
              ))}
            </ProgressSection>
          ) : null}
        </div>
      )}
    </Card>
  );
}
