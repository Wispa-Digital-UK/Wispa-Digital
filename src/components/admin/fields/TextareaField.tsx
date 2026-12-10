"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/FormField";
import { Textarea } from "@/components/ui/Textarea";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import type { TextareaFieldProps } from "@/types/admin";

export function TextareaField({ name, label, hint, required, className, defaultValue, rows, maxLength, placeholder }: TextareaFieldProps) {
  const error = useFieldError(name);
  const id = fieldId(name);
  const [length, setLength] = useState(defaultValue?.length ?? 0);
  return (
    <FormField
      label={label}
      htmlFor={id}
      hint={maxLength ? <>{hint ? <>{hint} · </> : null}{length}/{maxLength}</> : hint}
      error={error}
      required={required}
      className={className}
    >
      <Textarea
        {...fieldA11y(id, error, hint || maxLength)}
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ""}
        maxLength={maxLength}
        placeholder={placeholder}
        required={required}
        onChange={(event) => setLength(event.target.value.length)}
      />
    </FormField>
  );
}
