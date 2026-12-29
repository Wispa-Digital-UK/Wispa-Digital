import { PencilLine } from "lucide-react";
import { saveOfferAction } from "@/app/admin/(shell)/hiring/offers/actions";
import { SelectField, TextareaField, TextField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { salaryCurrencies, salaryPeriods } from "@/config/hiring";
import { labelOptions } from "@/lib/form-fields";
import type { OfferFormDialogProps } from "@/types/offers";

/** Writes an offer or changes it. Saving asks for approval; nothing goes to the candidate. */
export function OfferFormDialog({ applicationId, name, offer, expiresOn }: OfferFormDialogProps) {
  return (
    <FormDialog
      action={saveOfferAction.bind(null, applicationId)}
      title={offer ? `Change the offer for ${name}` : `Offer for ${name}`}
      description="It goes to the hiring manager for approval first. The candidate hears nothing until you send it."
      submitLabel="Save and ask for approval"
      trigger={
        <>
          <PencilLine aria-hidden="true" /> {offer ? "Change offer" : "Write offer"}
        </>
      }
      triggerVariant={offer ? "ghost" : "primary"}
      triggerSize="sm"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField name="salary" label="Salary" inputMode="numeric" required defaultValue={offer?.pay?.salary} placeholder="60000" />
        <SelectField name="currency" label="Currency" options={labelOptions(salaryCurrencies)} defaultValue={offer?.pay?.currency ?? "PKR"} />
        <SelectField name="period" label="Paid" options={labelOptions(salaryPeriods)} defaultValue={offer?.pay?.period ?? "month"} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="expiresOn" label="Last day to answer" type="date" required defaultValue={offer?.status === "draft" || offer?.status === "approved" ? offer.expiresOn : expiresOn} />
        <TextField name="joiningDate" label="Joining date" type="date" defaultValue={offer?.joiningDate} />
      </div>
      <TextareaField name="note" label="Note" rows={3} maxLength={2000} defaultValue={offer?.note} hint="Only for people who can see salaries." />
    </FormDialog>
  );
}
