"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { FormField } from "@/components/ui/FormField";
import { useAnyError } from "@/hooks/useAnyError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import type { TagsFieldProps } from "@/types/admin";

export function TagsField({ name, label, hint, className, defaultValue, placeholder = "Type and press Enter" }: TagsFieldProps) {
  const [tags, setTags] = useState(defaultValue);
  const [draft, setDraft] = useState("");
  const error = useAnyError(name);
  const id = fieldId(name);

  const add = () => {
    const value = draft.trim();
    if (value && !tags.includes(value)) setTags((current) => [...current, value]);
    setDraft("");
  };

  return (
    <FormField label={label} htmlFor={id} hint={hint ?? "Press Enter or comma to add."} error={error} className={className}>
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-ink-200 bg-card px-2 py-1.5 focus-within:border-accent-500 focus-within:ring-3 focus-within:ring-accent-500/15">
        {tags.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-md bg-ink-100 py-0.5 pr-1 pl-2 text-[13px] text-ink-800">
            {tag}
            <button
              type="button"
              onClick={() => setTags((current) => current.filter((t) => t !== tag))}
              className="rounded p-0.5 text-ink-500 hover:bg-ink-200 hover:text-ink-900"
              aria-label={`Remove ${tag}`}
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          {...fieldA11y(id, error, true)}
          value={draft}
          placeholder={tags.length === 0 ? placeholder : ""}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={add}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add();
            } else if (event.key === "Backspace" && !draft && tags.length) {
              setTags((current) => current.slice(0, -1));
            }
          }}
          className="min-w-32 flex-1 bg-transparent py-0.5 text-sm outline-none placeholder:text-ink-400"
        />
      </div>
      <input type="hidden" name={name} value={JSON.stringify(tags)} />
    </FormField>
  );
}
