"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import { buttonClasses } from "@/lib/ui-classes";
import { slugify } from "@/lib/utils";
import type { SlugFieldProps } from "@/types/admin";

/** Slug input that fills itself from the title until edited by hand. */
export function SlugField({ defaultValue = "", source = "title", prefix }: SlugFieldProps) {
  const error = useFieldError("slug");
  const id = fieldId("slug");
  const [value, setValue] = useState(defaultValue);
  const [touched, setTouched] = useState(Boolean(defaultValue));

  const generate = (form: HTMLFormElement | null) => {
    const input = form?.elements.namedItem(source);
    if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) setValue(slugify(input.value));
  };

  return (
    <FormField label="Slug" htmlFor={id} error={error} required hint={`URL: ${prefix}${value || "…"}`}>
      <div className="flex gap-2">
        <Input
          {...fieldA11y(id, error, true)}
          name="slug"
          value={value}
          required
          onFocus={(event) => {
            if (!touched && !value) generate(event.currentTarget.form);
          }}
          onChange={(event) => {
            setTouched(true);
            setValue(event.target.value);
          }}
          className="font-mono text-[13px]"
        />
        <button
          type="button"
          onClick={(event) => generate(event.currentTarget.form)}
          className={buttonClasses("secondary", "md", "shrink-0 px-3 text-[13px]")}
        >
          Generate
        </button>
      </div>
    </FormField>
  );
}
