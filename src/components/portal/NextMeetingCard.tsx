import { CalendarPlus, ExternalLink, Video } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { LocalTime } from "@/components/ui/LocalTime";
import { minutesBetween } from "@/lib/projects";
import { buttonClasses } from "@/lib/ui-classes";
import { externalHref } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { NextMeetingCardProps } from "@/types/portal";

/** The next meeting with its time in the client's zone and a Join button, or a way to book one when none is planned. */
export function NextMeetingCard({ meeting, showProject = false }: NextMeetingCardProps) {
  const href = meeting?.meetingUrl ? externalHref(meeting.meetingUrl) : null;
  return (
    <Card>
      <CardHeader title="Next meeting" />
      {meeting ? (
        <div className="space-y-4 px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-500/10 text-accent-600" aria-hidden="true">
              <Video className="size-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              {showProject ? (
                <Link href={`/portal/projects/${meeting.projectId}`} className="text-xs font-medium text-accent-700 hover:underline">
                  {meeting.projectName}
                </Link>
              ) : null}
              <p className="text-[14px] font-semibold text-ink-950">{meeting.title}</p>
              <p className="mt-0.5 text-[13px] text-ink-600">
                <LocalTime value={meeting.startsAt} format="weekdayDateTime" withZone />
              </p>
              <p className="text-xs text-ink-500">{minutesBetween(meeting.startsAt, meeting.endsAt)} minutes</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {href ? (
              <a href={href} target="_blank" rel="noreferrer" className={cn(buttonClasses("primary"), "flex-1")}>
                Join meeting <ExternalLink aria-hidden="true" />
              </a>
            ) : null}
            <Link href="/portal/meetings" className={cn(buttonClasses("secondary"), "flex-1")}>
              All meetings
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4 px-5 py-4">
          <p className="text-[13px] leading-6 text-ink-500">No meeting booked yet. Pick a time that suits you and we&rsquo;ll be there.</p>
          <Link href="/portal/meetings" className={cn(buttonClasses("secondary"), "w-full")}>
            <CalendarPlus aria-hidden="true" /> Book a meeting
          </Link>
        </div>
      )}
    </Card>
  );
}
