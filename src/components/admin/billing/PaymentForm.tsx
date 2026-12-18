"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { SelectField, TextField } from "@/components/admin/fields";
import { recordPaymentAction } from "@/app/admin/(shell)/invoices/actions";
import { paymentMethodLabels } from "@/config/billing";
import { isoDateIn } from "@/lib/billing";
import { labelOptions } from "@/lib/form-fields";
import type { PaymentFormProps } from "@/types/billing";

/** Records money received against an invoice; the amount starts at what is still owed. */
export function PaymentForm({ invoiceId, balance }: PaymentFormProps) {
  return (
    <AdminForm action={recordPaymentAction.bind(null, invoiceId)} submitLabel="Record payment" layout="inline" resetOnSuccess>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="amount" label="Amount (£)" required defaultValue={balance.toFixed(2)} />
        <TextField name="paidOn" label="Received on" type="date" required defaultValue={isoDateIn(0)} />
        <SelectField name="method" label="Paid by" options={labelOptions(paymentMethodLabels)} defaultValue="bank_transfer" required />
        <TextField name="reference" label="Reference" maxLength={200} placeholder="e.g. bank reference" autoComplete="off" />
      </div>
    </AdminForm>
  );
}
