import { CalendarClock } from "lucide-react";
import { rescheduleInterviewAction } from "@/app/admin/(shell)/hiring/interviews/actions";
import { RescheduleFields } from "@/components/admin/hiring/RescheduleFields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { zonedParts } from "@/lib/dates";
import { minutesBetween } from "@/lib/interviews";
import type { RescheduleDialogProps } from "@/types/hiring";

/** Moves an interview: same interview, new time or place. The candidate confirms again and reminders start over. */
export function RescheduleDialog({ interview, emailReady, calBooks, today }: RescheduleDialogProps) {
  const { day, time } = zonedParts(interview.startsAt, interview.timeZone);
  return (
    <FormDialog
      action={rescheduleInterviewAction.bind(null, interview.id)}
      title="Reschedule interview"
      description={`${interview.title} with ${interview.candidateName}. Times are on the clocks of the zone you pick.`}
      submitLabel="Move interview"
      size="lg"
      trigger={
        <>
          <CalendarClock aria-hidden="true" /> Reschedule
        </>
      }
      triggerSize="sm"
    >
      <RescheduleFields
        day={day}
        time={time}
        duration={minutesBetween(interview.startsAt, interview.endsAt)}
        timeZone={interview.timeZone}
        provider={interview.provider}
        meetingUrl={interview.meetingUrl}
        location={interview.location}
        phone={interview.candidatePhone}
        emailReady={emailReady}
        interviewId={interview.id}
        calBooks={calBooks}
        today={today}
      />
    </FormDialog>
  );
}
