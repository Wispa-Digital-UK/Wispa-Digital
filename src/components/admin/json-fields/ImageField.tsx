"use client";

import { useState } from "react";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { FormField } from "@/components/ui/FormField";
import { useAnyError } from "@/hooks/useAnyError";
import { fieldId } from "@/lib/form-fields";
import type { ImageFieldProps } from "@/types/admin";

export function ImageField({ name, label, hint, required, className, defaultValue }: ImageFieldProps) {
  const [value, setValue] = useState(defaultValue);
  const error = useAnyError(name);
  const id = fieldId(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <ImagePicker id={id} value={value} onChange={setValue} invalid={Boolean(error)} />
      <input type="hidden" name={name} value={value ? JSON.stringify(value) : ""} />
    </FormField>
  );
}
