import { declineOfferAction } from "@/app/admin/(shell)/hiring/offers/actions";
import { TextareaField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { OfferActionProps } from "@/types/offers";

/** They said no, and why if they told us. They stay in Selected until someone moves them. */
export function DeclineOfferDialog({ applicationId, name }: OfferActionProps) {
  return (
    <FormDialog
      action={declineOfferAction.bind(null, applicationId)}
      title={`${name} said no?`}
      description="The offer is marked as declined. Nothing is emailed."
      submitLabel="Mark as declined"
      trigger="Declined"
      triggerVariant="ghost"
      triggerSize="sm"
    >
      <TextareaField name="reason" label="Their reason" rows={3} maxLength={1000} hint="Optional. Only the team sees it." />
    </FormDialog>
  );
}
