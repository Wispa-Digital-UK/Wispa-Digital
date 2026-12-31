"use client";

import { Plus, Trash2 } from "lucide-react";
import { DragHandle } from "@/components/admin/data-table/DragHandle";
import { DragNote } from "@/components/admin/DragNote";
import { IconButton } from "@/components/admin/IconButton";
import { ContentFieldEditor } from "@/components/forms/ContentFieldEditor";
import { Button } from "@/components/ui/Button";
import { useDragOrder } from "@/hooks/useDragOrder";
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

  const { listRef, handle, note } = useDragOrder<HTMLOListElement>({ onMove: (from, to) => onChange(moveItem(value, from, to - from)) });

  return (
    <fieldset className="space-y-3">
      <legend className="text-[13px] font-medium text-ink-800">{spec.label}</legend>
      {spec.help ? <p className="text-[13px] text-ink-500">{spec.help}</p> : null}
      <ol ref={listRef} className="space-y-3">
        {value.map((item, index) => (
          <li key={index} className="rounded-card border border-line bg-ink-50/60 p-4 data-dragging:bg-ink-50 data-dragging:shadow-lift">
            <div className="mb-3 flex items-center gap-1">
              {editable ? <DragHandle {...handle(index, `${spec.itemLabel} ${index + 1}`)} className="-ml-2" /> : null}
              <p className="mr-auto text-xs font-semibold tracking-wide text-ink-500 uppercase">
                {spec.itemLabel} {index + 1}
              </p>
              {editable ? (
                <IconButton label={`Remove ${spec.itemLabel} ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))}>
                  <Trash2 />
                </IconButton>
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
      {editable ? <DragNote {...note} /> : null}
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
