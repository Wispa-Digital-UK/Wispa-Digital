"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/FormField";
import { Textarea } from "@/components/ui/Textarea";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import type { TextareaFieldProps } from "@/types/admin";

export function TextareaField({ name, label, hint, required, className, defaultValue, rows = 4, grow = false, maxLength, placeholder }: TextareaFieldProps) {
  const error = useFieldError(name);
  const id = fieldId(name);
  const [text, setText] = useState(defaultValue ?? "");
  return (
    <FormField
      label={label}
      htmlFor={id}
      hint={maxLength ? <>{hint ? <>{hint} · </> : null}{text.length}/{maxLength}</> : hint}
      error={error}
      required={required}
      className={className}
    >
      <Textarea
        {...fieldA11y(id, error, hint || maxLength)}
        name={name}
        // Browsers that can't size a box to its text count its lines instead.
        rows={grow ? Math.max(rows, text.split("\n").length) : rows}
        className={grow ? "field-sizing-content" : undefined}
        style={grow ? { minHeight: `${rows * 1.5 + 1.125}rem` } : undefined}
        defaultValue={defaultValue ?? ""}
        maxLength={maxLength}
        placeholder={placeholder}
        required={required}
        onChange={(event) => setText(event.target.value)}
      />
    </FormField>
  );
}
