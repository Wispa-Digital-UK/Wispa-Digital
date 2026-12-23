import { CalendarClock, CalendarX2, ExternalLink, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { meetingStatusLabels, meetingStatusTones } from "@/config/projects";
import { minutesBetween } from "@/lib/projects";
import { buttonClasses } from "@/lib/ui-classes";
import { externalHref } from "@/lib/url";
import { cn } from "@/lib/utils";
import { ShowMoreList } from "@/components/ui/ShowMoreList";
import type { PortalMeetingListProps } from "@/types/portal";
import { AddToCalendar } from "./AddToCalendar";
import { NewThreadButton } from "./NewThreadButton";

/**
 * The client's meetings: when (in their own time zone), which project, how long and the team's notes for them. One
 * still to come has Join, Add to calendar, and a way to move it: Cal.com's own pages for a Cal.com booking, a message
 * to the team for one they set up.
 */
export function PortalMeetingList({ meetings, empty, canMessage = false, initial }: PortalMeetingListProps) {
  if (!meetings.length) return empty;
  return (
    <ShowMoreList
      noun="meetings"
      initial={initial ?? meetings.length}
      className="divide-y divide-line"
      footerClassName="border-t border-line px-5 py-4"
      items={meetings.map((meeting) => {
        const href = meeting.meetingUrl ? externalHref(meeting.meetingUrl) : null;
        return (
          <li key={meeting.id} className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-5">
            <span
              className={cn("grid size-11 shrink-0 place-items-center rounded-xl", meeting.upcoming ? "bg-accent-500/10 text-accent-600" : "bg-ink-100 text-ink-500")}
              aria-hidden="true"
            >
              <CalendarClock className="size-5" />
            </span>
            <div className="min-w-56 flex-1 space-y-3">
              <div>
                <Link href={`/portal/projects/${meeting.projectId}`} className="text-xs font-medium text-accent-700 hover:underline">
                  {meeting.projectName}
                </Link>
                <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink-950">
                  {meeting.title}
                  {meeting.upcoming ? null : <Badge tone={meetingStatusTones[meeting.status]}>{meetingStatusLabels[meeting.status]}</Badge>}
                </p>
                <p className="mt-0.5 text-[13px] text-ink-600">
                  <LocalTime value={meeting.startsAt} format="weekdayDateTime" withZone /> · {minutesBetween(meeting.startsAt, meeting.endsAt)} min
                  {meeting.bookedByYou ? " · booked by you" : ""}
                </p>
              </div>

              {meeting.notes ? (
                <div className="rounded-xl bg-paper px-3.5 py-2.5 ring-1 ring-line ring-inset">
                  <p className="text-xs font-semibold text-ink-700">{meeting.upcoming ? "Notes from the team" : "Notes from the meeting"}</p>
                  <p className="mt-1 text-[13px] leading-6 whitespace-pre-line text-ink-700">{meeting.notes}</p>
                </div>
              ) : null}

              {meeting.upcoming ? (
                <div className="flex flex-wrap items-center gap-2">
                  {href ? (
                    <a href={href} target="_blank" rel="noreferrer" className={buttonClasses("primary")}>
                      Join meeting <ExternalLink aria-hidden="true" />
                    </a>
                  ) : null}
                  <AddToCalendar meeting={meeting} />
                  {meeting.change ? (
                    <>
                      <a href={meeting.change.reschedule} target="_blank" rel="noreferrer" className={buttonClasses("ghost")}>
                        <RefreshCw aria-hidden="true" /> Reschedule
                      </a>
                      <a href={meeting.change.cancel} target="_blank" rel="noreferrer" className={buttonClasses("ghost")}>
                        <CalendarX2 aria-hidden="true" /> Cancel
                      </a>
                    </>
                  ) : canMessage && !meeting.viaCal ? (
                    <NewThreadButton
                      projects={[{ value: meeting.projectId, label: meeting.projectName }]}
                      label="Ask for another time"
                      subject={`Another time for “${meeting.title}”`}
                      variant="ghost"
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    />
  );
}
