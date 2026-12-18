"use client";

import { FormField } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Select";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import type { CustomerPickerProps } from "@/types/billing";

/** Who a proposal is for: a lead or a client, in two groups. Posts "lead:<id>" or "client:<id>" as `customer`. */
export function CustomerPicker({ customers, defaultValue }: CustomerPickerProps) {
  const error = useFieldError("customer");
  const id = fieldId("customer");
  const hint = "Their name, company and email are written on the proposal.";
  return (
    <FormField label="For" htmlFor={id} hint={hint} error={error} required>
      <Select {...fieldA11y(id, error, hint)} name="customer" defaultValue={defaultValue ?? ""} required>
        <option value="" disabled>
          Choose a lead or client
        </option>
        {customers.clients.length ? (
          <optgroup label="Clients">
            {customers.clients.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ) : null}
        {customers.leads.length ? (
          <optgroup label="Leads">
            {customers.leads.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ) : null}
      </Select>
    </FormField>
  );
}
