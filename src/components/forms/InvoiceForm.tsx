"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { LineItemsEditor } from "@/components/admin/billing/LineItemsEditor";
import { SelectField, TextareaField, TextField } from "@/components/admin/fields";
import { DEFAULT_TAX_RATE, INVOICE_DUE_DAYS, defaultInvoiceNotes } from "@/config/billing";
import { isoDateIn } from "@/lib/billing";
import { toSelectOptions } from "@/lib/form-fields";
import type { InvoiceFormProps } from "@/types/forms";

export function InvoiceForm({ action, initial, clients, suggestions, defaultClientId, defaultProjectId }: InvoiceFormProps) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Save draft"}>
      <input type="hidden" name="proposalId" value={initial?.proposalId ?? ""} />
      <input type="hidden" name="projectId" value={initial ? (initial.projectId ?? "") : (defaultProjectId ?? "")} />
      <EditorLayout
        main={
          <>
            <FormSection title="Lines" description="One line per piece of work. Totals update as you type.">
              <LineItemsEditor
                initialItems={initial?.items ?? []}
                initialDiscount={initial?.totals.discount ?? 0}
                initialTaxRate={initial?.totals.taxRate ?? DEFAULT_TAX_RATE}
                suggestions={suggestions}
              />
            </FormSection>
            <FormSection title="Notes" description="Printed under the prices, e.g. how to pay.">
              <TextareaField name="notes" label="Notes" rows={4} maxLength={2000} defaultValue={initial ? initial.notes : defaultInvoiceNotes} />
            </FormSection>
          </>
        }
        aside={
          <FormSection title="Client and dates">
            <SelectField
              name="clientId"
              label="Client"
              required
              options={toSelectOptions(clients)}
              emptyLabel="Choose a client"
              defaultValue={initial?.clientId ?? defaultClientId}
              hint="Their name, company and email are written on the invoice."
            />
            <TextField name="issueDate" label="Issue date" type="date" required defaultValue={initial?.issueDate ?? isoDateIn(0)} />
            <TextField
              name="dueDate"
              label="Due date"
              type="date"
              required
              defaultValue={initial?.dueDate ?? isoDateIn(INVOICE_DUE_DAYS)}
              hint={`After this it shows as overdue. Usually ${INVOICE_DUE_DAYS} days.`}
            />
          </FormSection>
        }
      />
    </AdminForm>
  );
}
