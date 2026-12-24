"use client";

import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import type { TextFieldProps } from "@/types/admin";

export function TextField({ name, label, hint, required, className, defaultValue, type = "text", placeholder, maxLength, autoComplete, list, inputMode }: TextFieldProps) {
  const error = useFieldError(name);
  const id = fieldId(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <Input
        {...fieldA11y(id, error, hint)}
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete}
        list={list}
        inputMode={inputMode}
        required={required}
      />
    </FormField>
  );
}
