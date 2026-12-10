"use client";

import { ImagePicker } from "@/components/admin/ImagePicker";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { VideoPicker } from "@/components/admin/VideoPicker";
import { ContentListEditor } from "@/components/forms/ContentListEditor";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useAnyError } from "@/hooks/useAnyError";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import { imageValue, listValue, richTextValue, textValue, videoValue } from "@/lib/page-content";
import type { ContentFieldEditorProps } from "@/types/forms";

/** One page field, rendered from its spec as a controlled input. */
export function ContentFieldEditor({ path, spec, value, onChange }: ContentFieldEditorProps) {
  const error = useFieldError(path);
  // Images also report errors on nested keys (e.g. `.alt`); show the first one.
  const anyError = useAnyError(path);
  const id = fieldId(path);
  const required = (spec.kind === "text" || spec.kind === "textarea" || spec.kind === "link") && !spec.optional;

  switch (spec.kind) {
    case "text":
    case "link":
      return (
        <FormField label={spec.label} htmlFor={id} hint={spec.help} error={error} required={required}>
          <Input
            {...fieldA11y(id, error, spec.help)}
            value={textValue(value)}
            maxLength={spec.kind === "text" ? spec.max : 500}
            placeholder={spec.kind === "link" ? "/contact or https://…" : undefined}
            onChange={(event) => onChange(event.target.value)}
          />
        </FormField>
      );
    case "textarea": {
      const text = textValue(value);
      return (
        <FormField
          label={spec.label}
          htmlFor={id}
          hint={spec.max ? `${spec.help ? `${spec.help} · ` : ""}${text.length}/${spec.max}` : spec.help}
          error={error}
          required={required}
        >
          <Textarea
            {...fieldA11y(id, error, true)}
            rows={spec.rows ?? 3}
            value={text}
            maxLength={spec.max}
            onChange={(event) => onChange(event.target.value)}
          />
        </FormField>
      );
    }
    case "image":
      return (
        <FormField label={spec.label} htmlFor={id} hint={spec.help} error={anyError}>
          <ImagePicker id={id} value={imageValue(value)} onChange={onChange} invalid={Boolean(error)} />
        </FormField>
      );
    case "video":
      return (
        <FormField label={spec.label} htmlFor={id} hint={spec.help} error={anyError}>
          <VideoPicker id={id} value={videoValue(value)} onChange={onChange} invalid={Boolean(error)} />
        </FormField>
      );
    case "richtext":
      return (
        <div className="space-y-1.5">
          <p className="text-[13px] font-medium text-ink-800">{spec.label}</p>
          <RichTextEditor label={spec.label} value={richTextValue(value)} onChange={onChange} invalid={Boolean(error)} />
          {error ? <p className="text-[13px] text-danger-600" role="alert">{error}</p> : spec.help ? <p className="text-[13px] text-ink-500">{spec.help}</p> : null}
        </div>
      );
    case "select":
      return (
        <FormField label={spec.label} htmlFor={id} hint={spec.help} error={error}>
          <Select {...fieldA11y(id, error, spec.help)} value={textValue(value)} onChange={(event) => onChange(event.target.value)}>
            {spec.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
      );
    case "list":
      return <ContentListEditor path={path} spec={spec} value={listValue(value)} onChange={onChange} />;
  }
}
