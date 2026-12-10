"use client";

import { useState } from "react";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { useFieldError } from "@/hooks/useFieldError";
import { cn } from "@/lib/utils";
import type { RichTextFieldProps } from "@/types/admin";

/** Form-bound rich text field: posts the document as JSON. */
export function RichTextField({ name, label, hint, defaultValue, minHeight, className }: RichTextFieldProps) {
  const [value, setValue] = useState(defaultValue);
  const error = useFieldError(name);
  return (
    <div className={cn("space-y-1.5", className)}>
      <p className="text-[13px] font-medium text-ink-800">{label}</p>
      <RichTextEditor value={value} onChange={setValue} label={label} invalid={Boolean(error)} minHeight={minHeight} />
      {error ? (
        <p className="text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-ink-500">{hint}</p>
      ) : null}
      <input type="hidden" name={name} value={JSON.stringify(value)} />
    </div>
  );
}
