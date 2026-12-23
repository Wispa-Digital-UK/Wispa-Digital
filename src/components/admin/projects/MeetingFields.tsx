import { DateTimeField, SelectField, TextareaField, TextField } from "@/components/admin/fields";
import { MeetingTimeChoice } from "@/components/admin/projects/MeetingTimeChoice";
import { meetingLengths, meetingStatusLabels } from "@/config/projects";
import { labelOptions } from "@/lib/form-fields";
import { minutesBetween } from "@/lib/projects";
import type { MeetingFieldsProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

const lengthOptions = meetingLengths.map((minutes) => ({ value: String(minutes), label: minutes < 60 ? `${minutes} minutes` : `${minutes / 60} hour${minutes === 60 ? "" : "s"}` }));

/**
 * A meeting's details: when, how long, where to join, the team's notes and, once it exists, notes the client reads. A new one can be booked in a free Cal.com slot (when
 * its API is set up) or added by hand. A Cal.com booking's time comes from Cal.com, so it is shown, not edited:
 * moving it is done there and arrives by webhook.
 */
export function MeetingFields({ meeting, calBooks = false }: MeetingFieldsProps) {
  const length = meeting ? minutesBetween(meeting.startsAt, meeting.endsAt) : 30;
  const options = lengthOptions.some((option) => option.value === String(length)) ? lengthOptions : [...lengthOptions, { value: String(length), label: `${length} minutes` }];
  return (
    <>
      <TextField name="title" label="Title" required defaultValue={meeting?.title} maxLength={160} autoComplete="off" placeholder="Weekly check-in" />
      {!meeting && calBooks ? (
        <MeetingTimeChoice lengthOptions={options} />
      ) : meeting?.calBookingUid ? (
        <p className="rounded-xl bg-ink-50 px-4 py-3 text-[13px] leading-5 text-ink-600">
          <input type="hidden" name="startsAt" value={new Date(meeting.startsAt).toISOString()} />
          <input type="hidden" name="minutes" value={String(Math.min(Math.max(length, 5), 480))} />
          Booked on Cal.com for <strong className="font-medium text-ink-900"><LocalTime value={meeting.startsAt} withZone /></strong>, {length} min. To move it, reschedule in Cal.com and
          it updates here. Setting it to cancelled cancels the booking.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <DateTimeField name="startsAt" label="Starts" required defaultValue={meeting ? new Date(meeting.startsAt).toISOString() : null} />
          <SelectField name="minutes" label="Length" options={options} defaultValue={String(length)} required />
        </div>
      )}
      {!meeting && calBooks ? null : (
        <TextField name="meetingUrl" label="Join link" type="url" defaultValue={meeting?.meetingUrl} maxLength={500} placeholder="https://meet.google.com/…" />
      )}
      {meeting ? <SelectField name="status" label="Status" options={labelOptions(meetingStatusLabels)} defaultValue={meeting.status} required /> : null}
      <TextareaField name="notes" label="Team notes" rows={3} maxLength={2000} defaultValue={meeting?.notes} hint="Agenda, or what was agreed. Only the team sees these." />
      {meeting ? (
        <TextareaField
          name="clientNotes"
          label="Notes for the client"
          rows={3}
          maxLength={2000}
          defaultValue={meeting.clientNotes}
          hint="Shown under this meeting in the client's portal: a short recap and next steps. Leave out anything internal."
        />
      ) : null}
    </>
  );
}
