import { PencilLine } from "lucide-react";
import { setRejectionReasonAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { TextareaField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { RejectionReasonDialogProps } from "@/types/hiring";

/** Edits the team's private reason for turning someone down. */
export function RejectionReasonDialog({ applicationId, reason }: RejectionReasonDialogProps) {
  return (
    <FormDialog
      action={setRejectionReasonAction.bind(null, applicationId)}
      title="Internal reason"
      description="Only the team sees this. It is never sent to the candidate."
      submitLabel="Save reason"
      trigger={
        <>
          <PencilLine aria-hidden="true" /> {reason ? "Edit reason" : "Add reason"}
        </>
      }
      triggerVariant="ghost"
      triggerSize="sm"
    >
      <TextareaField name="reason" label="Reason" defaultValue={reason} rows={4} maxLength={1000} />
    </FormDialog>
  );
}
