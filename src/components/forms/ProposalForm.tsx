"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { CustomerPicker } from "@/components/admin/billing/CustomerPicker";
import { LineItemsEditor } from "@/components/admin/billing/LineItemsEditor";
import { TextareaField, TextField } from "@/components/admin/fields";
import { DEFAULT_TAX_RATE, PROPOSAL_VALID_DAYS, defaultProposalTerms } from "@/config/billing";
import { isoDateIn } from "@/lib/billing";
import type { ProposalFormProps } from "@/types/forms";

export function ProposalForm({ action, initial, customers, suggestions, defaults, brief }: ProposalFormProps) {
  const customer = initial ? (initial.leadId ? `lead:${initial.leadId}` : initial.clientId ? `client:${initial.clientId}` : undefined) : defaults.customer;
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Save draft"}>
      <input type="hidden" name="projectId" value={initial ? (initial.projectId ?? "") : (defaults.projectId ?? "")} />
      <EditorLayout
        main={
          <>
            <FormSection title="The work" description="One line per piece of work. Totals update as you type.">
              <TextField name="title" label="Title" required maxLength={160} defaultValue={initial?.title ?? defaults.title} placeholder="e.g. New website and SEO" />
              <LineItemsEditor
                initialItems={initial?.items ?? defaults.items ?? []}
                initialDiscount={initial?.totals.discount ?? 0}
                initialTaxRate={initial?.totals.taxRate ?? DEFAULT_TAX_RATE}
                suggestions={suggestions}
              />
            </FormSection>
            <FormSection title="Notes and terms" description="Printed under the prices.">
              <TextareaField name="notes" label="Notes" rows={4} maxLength={2000} defaultValue={initial?.notes} placeholder="Timeline, what’s included, next steps…" />
              <TextareaField name="terms" label="Terms" rows={4} maxLength={4000} defaultValue={initial ? initial.terms : defaultProposalTerms} />
            </FormSection>
          </>
        }
        aside={
          <>
            {brief}
            <FormSection title="Customer">
              <CustomerPicker customers={customers} defaultValue={customer} />
              <TextField
                name="validUntil"
                label="Valid until"
                type="date"
                required
                defaultValue={initial?.validUntil ?? isoDateIn(PROPOSAL_VALID_DAYS)}
                hint="After this date they can’t accept it."
              />
            </FormSection>
          </>
        }
      />
    </AdminForm>
  );
}
