"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import type { WordsInputProps } from "@/types/scoring";

const wordsOf = (text: string) => [...new Set(text.split(/[,\n]/).map((word) => word.trim()).filter(Boolean))];

/** Words separated by commas. */
export function WordsInput({ id, label, value, onChange, hint, placeholder, disabled }: WordsInputProps) {
  const [text, setText] = useState(value.join(", "));
  return (
    <FormField label={label} htmlFor={id} hint={hint}>
      <Input
        id={id}
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        aria-describedby={hint ? `${id}-desc` : undefined}
        onChange={(event) => {
          setText(event.target.value);
          onChange(wordsOf(event.target.value));
        }}
      />
    </FormField>
  );
}
