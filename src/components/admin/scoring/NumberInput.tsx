"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import type { NumberInputProps } from "@/types/scoring";

/** A number typed freely ("3." on the way to 3.5), passed on once it is one. Empty is null. */
export function NumberInput({ id, label, value, onChange, hint, max, disabled, hideLabel, placeholder }: NumberInputProps) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const number = Number(text.replace(",", "."));
  const wrong = text.trim() !== "" && (!Number.isFinite(number) || number < 0 || (max !== undefined && number > max));
  return (
    <FormField label={<span className={cn(hideLabel && "sr-only")}>{label}</span>} htmlFor={id} hint={hint} error={wrong ? `Enter a number${max === undefined ? "" : ` up to ${max}`}` : undefined}>
      <Input
        id={id}
        inputMode="decimal"
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        aria-invalid={wrong || undefined}
        aria-describedby={wrong || hint ? `${id}-desc` : undefined}
        onChange={(event) => {
          setText(event.target.value);
          const next = Number(event.target.value.replace(",", "."));
          if (event.target.value.trim() === "") onChange(null);
          else if (Number.isFinite(next)) onChange(next);
        }}
      />
    </FormField>
  );
}
