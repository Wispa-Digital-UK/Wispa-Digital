"use client";

import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import type { SchemaInputProps } from "@/types/admin";

/** One structured-data text field, showing the server's error for its path. */
export function SchemaInput({ path, label, value, onChange, hint, required, placeholder, maxLength, rows, type = "text" }: SchemaInputProps) {
  const error = useFieldError(path);
  const id = fieldId(path);
  const shared = { ...fieldA11y(id, error, hint), value, placeholder, maxLength };
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required}>
      {rows ? (
        <Textarea {...shared} rows={rows} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input {...shared} type={type} onChange={(event) => onChange(event.target.value)} />
      )}
    </FormField>
  );
}
