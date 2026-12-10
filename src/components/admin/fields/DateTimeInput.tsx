"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId, toDateTimeLocal } from "@/lib/form-fields";
import type { DateTimeInputProps } from "@/types/admin";

export function DateTimeInput({ name, label, hint, required, className, defaultValue, ready }: DateTimeInputProps) {
  const error = useFieldError(name);
  const id = fieldId(name);
  const [local, setLocal] = useState(() => (ready ? toDateTimeLocal(defaultValue) : ""));
  const iso = ready ? (local ? new Date(local).toISOString() : "") : (defaultValue ?? "");
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <Input
        {...fieldA11y(id, error, hint)}
        type="datetime-local"
        value={local}
        disabled={!ready}
        onChange={(event) => setLocal(event.target.value)}
      />
      <input type="hidden" name={name} value={iso} />
    </FormField>
  );
}
