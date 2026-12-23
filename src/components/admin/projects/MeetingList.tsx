import { CalendarClock, CalendarX, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { cancelMeetingAction, deleteMeetingAction, updateMeetingAction } from "@/app/admin/(shell)/projects/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { meetingStatusLabels, meetingStatusTones } from "@/config/projects";
import { minutesBetween } from "@/lib/projects";
import { externalHref } from "@/lib/url";
import type { MeetingListProps } from "@/types/admin";
import { FormDialog } from "./FormDialog";
import { MeetingFields } from "./MeetingFields";
import { LocalTime } from "@/components/ui/LocalTime";

/** A project's meetings: when, how to join, who booked and where each stands, with edit, cancel and delete for the team. */
export function MeetingList({ meetings, canEdit }: MeetingListProps) {
  if (!meetings.length) return <p className="text-sm text-ink-500">No meetings yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {meetings.map((meeting) => {
        const href = meeting.meetingUrl ? externalHref(meeting.meetingUrl) : null;
        return (
          <li key={meeting.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3.5 first:pt-0 last:pb-0">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-500/10 text-accent-600" aria-hidden="true">
              <CalendarClock className="size-4.5" />
            </span>
            <div className="min-w-48 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink-950">
                {meeting.title}
                <Badge tone={meetingStatusTones[meeting.status]}>{meetingStatusLabels[meeting.status]}</Badge>
                {meeting.calBookingUid ? <Badge tone="neutral">Cal.com</Badge> : null}
                {meeting.clientBooked ? <Badge tone="accent">Booked by client</Badge> : null}
              </p>
              <p className="mt-0.5 text-xs text-ink-500">
                <LocalTime value={meeting.startsAt} withZone /> · {minutesBetween(meeting.startsAt, meeting.endsAt)} min
                {meeting.createdByName ? ` · added by ${meeting.createdByName}` : ""}
                {meeting.attendee ? ` · ${meeting.attendee.name ? `${meeting.attendee.name} (${meeting.attendee.email})` : meeting.attendee.email}` : ""}
              </p>
              {meeting.notes ? <p className="mt-1.5 text-[13px] leading-5 whitespace-pre-line text-ink-600">{meeting.notes}</p> : null}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {href && meeting.status === "scheduled" ? (
                <a href={href} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-accent-700 hover:bg-accent-50">
                  Join <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ) : null}
              {canEdit ? (
                <>
                  <FormDialog
                    action={updateMeetingAction.bind(null, meeting.id)}
                    title="Edit meeting"
                    submitLabel="Save meeting"
                    trigger={<Pencil aria-hidden="true" />}
                    triggerLabel={`Edit ${meeting.title}`}
                    triggerVariant="ghost"
                    triggerSize="sm"
                  >
                    <MeetingFields meeting={meeting} />
                  </FormDialog>
                  {meeting.upcoming ? (
                    <ActionButton
                      action={cancelMeetingAction.bind(null, meeting.id)}
                      variant="ghost"
                      size="sm"
                      ariaLabel={`Cancel ${meeting.title}`}
                      confirm={{
                        title: `Cancel “${meeting.title}”?`,
                        body: meeting.calBookingUid ? "The booking is cancelled in Cal.com too, and the attendee is told." : "The client sees it as cancelled in their portal.",
                        confirmLabel: "Cancel meeting",
                      }}
                    >
                      <CalendarX aria-hidden="true" />
                    </ActionButton>
                  ) : null}
                  <ActionButton
                    action={deleteMeetingAction.bind(null, meeting.id)}
                    variant="ghost"
                    size="sm"
                    ariaLabel={`Delete ${meeting.title}`}
                    confirm={{ title: `Delete “${meeting.title}”?`, body: "To keep a record of it, mark it cancelled instead.", confirmLabel: "Delete" }}
                  >
                    <Trash2 aria-hidden="true" />
                  </ActionButton>
                </>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
