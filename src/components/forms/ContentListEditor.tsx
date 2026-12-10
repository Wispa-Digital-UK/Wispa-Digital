"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { IconButton } from "@/components/admin/IconButton";
import { ContentFieldEditor } from "@/components/forms/ContentFieldEditor";
import { Button } from "@/components/ui/Button";
import { useFieldError } from "@/hooks/useFieldError";
import { moveItem } from "@/lib/array";
import { blankItem } from "@/lib/page-content";
import type { ContentListEditorProps } from "@/types/forms";

/** Repeatable group of page fields (cards, steps, FAQs). */
export function ContentListEditor({ path, spec, value, onChange }: ContentListEditorProps) {
  const error = useFieldError(path);
  const max = spec.max ?? 30;
  // Fixed lists keep their items: the design is built around exactly these.
  const editable = !spec.fixed;

  const update = (index: number, key: string, fieldValue: unknown) =>
    onChange(value.map((item, i) => (i === index ? { ...item, [key]: fieldValue } : item)));

  const move = (index: number, delta: number) => onChange(moveItem(value, index, delta));

  return (
    <fieldset className="space-y-3">
      <legend className="text-[13px] font-medium text-ink-800">{spec.label}</legend>
      {spec.help ? <p className="text-[13px] text-ink-500">{spec.help}</p> : null}
      <ol className="space-y-3">
        {value.map((item, index) => (
          <li key={index} className="rounded-card border border-line bg-ink-50/60 p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">
                {spec.itemLabel} {index + 1}
              </p>
              {editable ? (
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
              ) : null}
            </div>
            <div className="space-y-4">
              {Object.entries(spec.fields).map(([key, fieldSpec]) => (
                <ContentFieldEditor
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
      {editable && value.length < max ? (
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
