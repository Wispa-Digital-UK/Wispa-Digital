import { UserRoundX } from "lucide-react";
import { rejectApplicantAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { TextareaField } from "@/components/admin/fields";
import type { RejectDialogProps } from "@/types/hiring";

/** Turns an applicant down with an internal reason. No email goes; HR sends one separately, after reading it. */
export function RejectDialog({ applicationId, name, variant = "ghost", size = "sm" }: RejectDialogProps) {
  return (
    <FormDialog
      action={rejectApplicantAction.bind(null, applicationId)}
      title={`Reject ${name}?`}
      description="They move to Rejected. Nothing is sent to them: you can email them afterwards, once you have read the message."
      submitLabel="Reject"
      trigger={
        <>
          <UserRoundX aria-hidden="true" /> Reject
        </>
      }
      triggerVariant={variant}
      triggerSize={size}
    >
      <TextareaField name="reason" label="Internal reason (optional)" hint="Only the team sees this. It is never sent to the candidate." rows={4} maxLength={1000} />
    </FormDialog>
  );
}
