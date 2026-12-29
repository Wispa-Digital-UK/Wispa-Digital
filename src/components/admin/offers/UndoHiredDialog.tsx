import { undoHiredAction } from "@/app/admin/(shell)/hiring/offers/actions";
import { TextareaField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { OfferActionProps } from "@/types/offers";

/** Takes back “hired” when it was a mistake, or when they never started. */
export function UndoHiredDialog({ applicationId, name }: OfferActionProps) {
  return (
    <FormDialog
      action={undoHiredAction.bind(null, applicationId)}
      title={`${name} isn’t hired after all?`}
      description="They go back to “Offer accepted” and the position is open again. The history keeps this."
      submitLabel="Move back"
      trigger="Not hired after all"
      triggerVariant="ghost"
      triggerSize="sm"
    >
      <TextareaField name="reason" label="Why" required rows={3} maxLength={1000} />
    </FormDialog>
  );
}
