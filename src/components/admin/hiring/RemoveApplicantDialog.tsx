import { Trash2 } from "lucide-react";
import { removeApplicantAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { SelectField, TextField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { removalReasons } from "@/config/hiring";
import { plural } from "@/lib/text";
import { REMOVAL_REASONS, type RemoveApplicantDialogProps } from "@/types/hiring";

/** Removes one person for good, with why and their name typed. Shows what else of theirs goes, and what doesn't. */
export function RemoveApplicantDialog({ applicationId, name, others, documents }: RemoveApplicantDialogProps) {
  return (
    <FormDialog
      action={removeApplicantAction.bind(null, applicationId)}
      title={`Remove ${name} for good?`}
      description="Their CV, scores, notes, interviews, emails and history are deleted. This can’t be undone. To only take them off the lists, archive them."
      submitLabel="Remove for good"
      submitVariant="danger"
      trigger={
        <>
          <Trash2 aria-hidden="true" /> Remove for good
        </>
      }
      triggerVariant="danger"
      triggerSize="sm"
    >
      <SelectField name="reason" label="Why" required emptyLabel="Pick a reason" options={REMOVAL_REASONS.map((reason) => ({ value: reason, label: removalReasons[reason].label }))} />
      {others.length ? (
        <div className="rounded-xl bg-ink-950/[0.03] px-4 py-3 text-sm text-ink-800">
          <p>If they asked for it, their other applications go too:</p>
          <ul className="mt-1.5 list-disc pl-5">
            {others.map((other) => (
              <li key={other.id}>{other.jobTitle}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {documents ? (
        <p className="rounded-xl bg-warning-50 px-4 py-3 text-sm text-ink-800 ring-1 ring-warning-500/25 ring-inset">
          {plural(documents, "file")} in HR documents {documents === 1 ? "is" : "are"} tied to them and won’t be removed here. Delete {documents === 1 ? "it" : "them"} in Documents first, if needed.
        </p>
      ) : null}
      <TextField name="name" label="Type their name to confirm" required placeholder={name} maxLength={200} autoComplete="off" />
    </FormDialog>
  );
}
