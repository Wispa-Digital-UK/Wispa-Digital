import { RotateCcw } from "lucide-react";
import { reopenApplicantAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { TextareaField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { atsStages } from "@/config/ats";
import type { ReopenDialogProps } from "@/types/hiring";

/** Puts someone who was rejected or withdrew back in the stage they were in, with why. */
export function ReopenDialog({ applicationId, name, cameFrom }: ReopenDialogProps) {
  return (
    <FormDialog
      action={reopenApplicantAction.bind(null, applicationId)}
      title={`Move ${name} back?`}
      description={`They go back to ${atsStages[cameFrom ?? "new"].label}. The history keeps what happened. Nothing is emailed.`}
      submitLabel="Move back"
      trigger={
        <>
          <RotateCcw aria-hidden="true" /> Move back
        </>
      }
      triggerVariant="ghost"
      triggerSize="sm"
    >
      <TextareaField name="reason" label="Why" required rows={3} maxLength={1000} hint="Only the team sees it." />
    </FormDialog>
  );
}
