import { CalendarX } from "lucide-react";
import { cancelInterviewAction } from "@/app/admin/(shell)/hiring/interviews/actions";
import { SwitchField, TextareaField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { CancelInterviewDialogProps } from "@/types/hiring";

/** Cancels an interview, with a reason for the team; the candidate is told only if you choose, without the reason. */
export function CancelInterviewDialog({ interviewId, candidateName, emailReady, calBooked }: CancelInterviewDialogProps) {
  return (
    <FormDialog
      action={cancelInterviewAction.bind(null, interviewId)}
      title="Cancel interview?"
      description={`The interviewers are told. It stays in the history as cancelled.${calBooked ? " The Cal.com booking is cancelled too, and Cal.com emails the candidate." : ""}`}
      submitLabel="Cancel interview"
      trigger={
        <>
          <CalendarX aria-hidden="true" /> Cancel
        </>
      }
      triggerVariant="ghost"
      triggerSize="sm"
    >
      <TextareaField name="reason" label="Reason (optional)" hint="Only the team sees this." rows={3} maxLength={1000} />
      <SwitchField
        name="notify"
        label={`Email ${candidateName} that it is cancelled`}
        description={emailReady ? "Uses the “Interview cancelled” wording from Hiring settings." : "Email isn’t set up yet, so nothing can be sent."}
        defaultChecked={false}
      />
    </FormDialog>
  );
}
