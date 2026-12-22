import { DateTimeField, SelectField, TextareaField, TextField } from "@/components/admin/fields";
import { meetingLengths, meetingStatusLabels } from "@/config/projects";
import { labelOptions } from "@/lib/form-fields";
import { minutesBetween } from "@/lib/projects";
import { formatDateTime } from "@/lib/utils";
import type { MeetingFieldsProps } from "@/types/admin";

const lengthOptions = meetingLengths.map((minutes) => ({ value: String(minutes), label: minutes < 60 ? `${minutes} minutes` : `${minutes / 60} hour${minutes === 60 ? "" : "s"}` }));

/**
 * A meeting's details: when, how long, where to join, and notes. A Cal.com booking's time comes from Cal.com, so it
 * is shown, not edited: moving it is done there and arrives by webhook.
 */
export function MeetingFields({ meeting, calBooks = false }: MeetingFieldsProps) {
  const booksOnCal = calBooks && !meeting;
  const length = meeting ? minutesBetween(meeting.startsAt, meeting.endsAt) : 30;
  const options = lengthOptions.some((option) => option.value === String(length)) ? lengthOptions : [...lengthOptions, { value: String(length), label: `${length} minutes` }];
  return (
    <>
      <TextField name="title" label="Title" required defaultValue={meeting?.title} maxLength={160} autoComplete="off" placeholder="Weekly check-in" />
      {meeting?.calBookingUid ? (
        <p className="rounded-xl bg-ink-50 px-4 py-3 text-[13px] leading-5 text-ink-600">
          <input type="hidden" name="startsAt" value={new Date(meeting.startsAt).toISOString()} />
          <input type="hidden" name="minutes" value={String(Math.min(Math.max(length, 5), 480))} />
          Booked on Cal.com for <strong className="font-medium text-ink-900">{formatDateTime(meeting.startsAt)}</strong>, {length} min. To move it, reschedule in Cal.com and
          it updates here. Setting it to cancelled cancels the booking.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <DateTimeField name="startsAt" label="Starts" required defaultValue={meeting ? new Date(meeting.startsAt).toISOString() : null} />
          <SelectField
            name="minutes"
            label="Length"
            options={options}
            defaultValue={String(length)}
            required
            hint={booksOnCal ? "Booked on Cal.com, it takes the event’s own length." : undefined}
          />
        </div>
      )}
      <TextField
        name="meetingUrl"
        label="Join link"
        type="url"
        defaultValue={meeting?.meetingUrl}
        maxLength={500}
        placeholder={booksOnCal ? "Leave blank to book on Cal.com" : "https://meet.google.com/…"}
        hint={
          booksOnCal
            ? "Blank: Cal.com books it, makes the Google Meet link, adds it to the calendar and emails the client the invite. Paste a link only for a call set up elsewhere."
            : undefined
        }
      />
      {meeting ? <SelectField name="status" label="Status" options={labelOptions(meetingStatusLabels)} defaultValue={meeting.status} required /> : null}
      <TextareaField name="notes" label="Notes" rows={3} maxLength={2000} defaultValue={meeting?.notes} hint="Agenda, or what was agreed." />
    </>
  );
}
