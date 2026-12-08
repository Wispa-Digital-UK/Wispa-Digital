"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { AdminForm, useFieldError } from "@/components/admin/AdminForm";
import { FormSection } from "@/components/admin/FormSection";
import { fieldId } from "@/components/admin/fields";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { IconButton } from "@/components/admin/json-fields";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input, Textarea } from "@/components/ui/Input";
import type { FieldMap, FieldSpec, GroupMap, ListField } from "@/lib/page-fields";
import { emptyDoc } from "@/lib/rich-text";
import type { FormAction } from "@/types/actions";
import type { ImageRef, RichTextDoc } from "@/types/content";

type Values = Record<string, unknown>;

const isRecord = (value: unknown): value is Values => typeof value === "object" && value !== null && !Array.isArray(value);

function blankValue(spec: FieldSpec): unknown {
  switch (spec.kind) {
    case "image":
      return null;
    case "richtext":
      return emptyDoc();
    case "list":
      return [];
    default:
      return "";
  }
}

function blankItem(fields: FieldMap): Values {
  return Object.fromEntries(Object.entries(fields).map(([key, spec]) => [key, blankValue(spec)]));
}

interface PageContentFormProps {
  action: FormAction;
  groups: GroupMap;
  initial: Record<string, Values>;
}

/** Editor generated from a page's field spec (src/config/pages). Posts the whole document as JSON. */
export function PageContentForm({ action, groups, initial }: PageContentFormProps) {
  const [content, setContent] = useState(initial);

  const setField = (groupKey: string, fieldKey: string, value: unknown) =>
    setContent((current) => ({ ...current, [groupKey]: { ...current[groupKey], [fieldKey]: value } }));

  return (
    <AdminForm action={action} submitLabel="Save page">
      <div className="space-y-6">
        {Object.entries(groups).map(([groupKey, group]) => (
          <FormSection key={groupKey} title={group.title} description={group.description}>
            {Object.entries(group.fields).map(([fieldKey, spec]) => (
              <FieldEditor
                key={fieldKey}
                path={`${groupKey}.${fieldKey}`}
                spec={spec}
                value={content[groupKey]?.[fieldKey]}
                onChange={(value) => setField(groupKey, fieldKey, value)}
              />
            ))}
          </FormSection>
        ))}
      </div>
      <input type="hidden" name="content" value={JSON.stringify(content)} />
    </AdminForm>
  );
}

interface FieldEditorProps {
  path: string;
  spec: FieldSpec;
  value: unknown;
  onChange: (value: unknown) => void;
}

function FieldEditor({ path, spec, value, onChange }: FieldEditorProps) {
  const error = useFieldError(path);
  const imageError = useImageError(path);
  const id = fieldId(path);
  const required = (spec.kind === "text" || spec.kind === "textarea" || spec.kind === "link") && !spec.optional;
  const describedBy = error || spec.help ? `${id}-desc` : undefined;

  switch (spec.kind) {
    case "text":
    case "link":
      return (
        <FormField label={spec.label} htmlFor={id} hint={spec.help} error={error} required={required}>
          <Input
            id={id}
            value={typeof value === "string" ? value : ""}
            maxLength={spec.kind === "text" ? spec.max : 500}
            placeholder={spec.kind === "link" ? "/contact or https://…" : undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onChange={(event) => onChange(event.target.value)}
          />
        </FormField>
      );
    case "textarea": {
      const text = typeof value === "string" ? value : "";
      return (
        <FormField
          label={spec.label}
          htmlFor={id}
          hint={spec.max ? `${spec.help ? `${spec.help} · ` : ""}${text.length}/${spec.max}` : spec.help}
          error={error}
          required={required}
        >
          <Textarea
            id={id}
            rows={spec.rows ?? 3}
            value={text}
            maxLength={spec.max}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-desc`}
            onChange={(event) => onChange(event.target.value)}
          />
        </FormField>
      );
    }
    case "image":
      return (
        <FormField label={spec.label} htmlFor={id} hint={spec.help} error={error ?? imageError}>
          <ImagePicker id={id} value={isRecord(value) ? (value as unknown as ImageRef) : null} onChange={onChange} invalid={Boolean(error)} />
        </FormField>
      );
    case "richtext":
      return (
        <div className="space-y-1.5">
          <p className="text-[13px] font-medium text-ink-800">{spec.label}</p>
          <RichTextEditor
            label={spec.label}
            value={isRecord(value) && value.type === "doc" ? (value as unknown as RichTextDoc) : emptyDoc()}
            onChange={onChange}
            invalid={Boolean(error)}
          />
          {error ? <p className="text-[13px] text-danger-600" role="alert">{error}</p> : spec.help ? <p className="text-[13px] text-ink-500">{spec.help}</p> : null}
        </div>
      );
    case "list":
      return <ListEditor path={path} spec={spec} value={Array.isArray(value) ? (value as Values[]) : []} onChange={onChange} />;
  }
}

/** Errors nested under an image value (e.g. `.alt`), collapsed to one message. */
function useImageError(path: string): string | undefined {
  const alt = useFieldError(`${path}.alt`);
  const src = useFieldError(`${path}.src`);
  return alt ?? src;
}

function ListEditor({ path, spec, value, onChange }: { path: string; spec: ListField; value: Values[]; onChange: (value: unknown) => void }) {
  const error = useFieldError(path);
  const max = spec.max ?? 30;

  const update = (index: number, key: string, fieldValue: unknown) =>
    onChange(value.map((item, i) => (i === index ? { ...item, [key]: fieldValue } : item)));

  const move = (index: number, delta: number) => {
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };

  return (
    <fieldset className="space-y-3">
      <legend className="text-[13px] font-medium text-ink-800">{spec.label}</legend>
      {spec.help ? <p className="text-[13px] text-ink-500">{spec.help}</p> : null}
      <ol className="space-y-3">
        {value.map((item, index) => (
          <li key={index} className="rounded-lg border border-ink-200 bg-ink-50/50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">
                {spec.itemLabel} {index + 1}
              </p>
              <div className="flex">
                <IconButton label={`Move ${spec.itemLabel} ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowUp />
                </IconButton>
                <IconButton label={`Move ${spec.itemLabel} ${index + 1} down`} disabled={index === value.length - 1} onClick={() => move(index, 1)}>
                  <ArrowDown />
                </IconButton>
                <IconButton label={`Remove ${spec.itemLabel} ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))}>
                  <Trash2 />
                </IconButton>
              </div>
            </div>
            <div className="space-y-4">
              {Object.entries(spec.fields).map(([key, fieldSpec]) => (
                <FieldEditor
                  key={key}
                  path={`${path}.${index}.${key}`}
                  spec={fieldSpec}
                  value={item[key]}
                  onChange={(fieldValue) => update(index, key, fieldValue)}
                />
              ))}
            </div>
          </li>
        ))}
      </ol>
      {value.length < max ? (
        <Button variant="secondary" size="sm" onClick={() => onChange([...value, blankItem(spec.fields)])}>
          <Plus aria-hidden="true" /> Add {spec.itemLabel.toLowerCase()}
        </Button>
      ) : null}
      {error ? (
        <p className="text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
