import { CalendarClock, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { meetingStatusLabels, meetingStatusTones } from "@/config/projects";
import { minutesBetween } from "@/lib/projects";
import { externalHref } from "@/lib/url";
import type { PortalMeetingListProps } from "@/types/portal";
import { LocalTime } from "@/components/ui/LocalTime";

/** The client's meetings: when, which project, how long, and a Join link while it's still to come. */
export function PortalMeetingList({ meetings, empty }: PortalMeetingListProps) {
  if (!meetings.length) return empty;
  return (
    <ul className="divide-y divide-line">
      {meetings.map((meeting) => {
        const href = meeting.meetingUrl ? externalHref(meeting.meetingUrl) : null;
        return (
          <li key={meeting.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 px-5 py-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-500/10 text-accent-600" aria-hidden="true">
              <CalendarClock className="size-4.5" />
            </span>
            <div className="min-w-48 flex-1">
              <Link href={`/portal/projects/${meeting.projectId}`} className="text-xs font-medium text-accent-700 hover:underline">
                {meeting.projectName}
              </Link>
              <p className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-ink-950">
                {meeting.title}
                {meeting.upcoming ? null : <Badge tone={meetingStatusTones[meeting.status]}>{meetingStatusLabels[meeting.status]}</Badge>}
              </p>
              <p className="mt-0.5 text-xs text-ink-500">
                <LocalTime value={meeting.startsAt} withZone /> · {minutesBetween(meeting.startsAt, meeting.endsAt)} min{meeting.bookedByYou ? " · booked by you" : ""}
              </p>
            </div>
            {href && meeting.upcoming ? (
              <a href={href} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-accent-700 hover:bg-accent-50">
                Join <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
