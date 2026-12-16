"use client";

import { FormField } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Select";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import type { SelectFieldProps } from "@/types/admin";

export function SelectField({ name, label, hint, required, className, defaultValue, options, emptyLabel, onChange }: SelectFieldProps) {
  const error = useFieldError(name);
  const id = fieldId(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <Select
        {...fieldA11y(id, error, hint)}
        name={name}
        defaultValue={defaultValue ?? ""}
        required={required}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      >
        {emptyLabel !== undefined ? <option value="">{emptyLabel}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </FormField>
  );
}
