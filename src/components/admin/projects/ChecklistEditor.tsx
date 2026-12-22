"use client";

import { Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { useFieldError } from "@/hooks/useFieldError";
import type { ChecklistEditorProps } from "@/types/admin";
import type { ChecklistItem } from "@/types/models/projects";

/** A task's checklist: tick, add and take off items. It travels to the server as JSON in one hidden input. */
export function ChecklistEditor({ name, defaultValue }: ChecklistEditorProps) {
  const [items, setItems] = useState<ChecklistItem[]>(defaultValue);
  const [draft, setDraft] = useState("");
  const error = useFieldError(name);
  const id = useId();

  const add = () => {
    const text = draft.trim();
    if (!text || items.length >= 30) return;
    setItems([...items, { text, done: false }]);
    setDraft("");
  };

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-[13px] font-medium text-ink-800">
        Checklist {items.length ? <span className="font-normal text-ink-500">· {items.filter((item) => item.done).length} of {items.length} done</span> : null}
      </legend>
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      {items.length ? (
        <ul className="grid gap-1">
          {items.map((item, index) => (
            <li key={`${index}-${item.text}`} className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-ink-50">
              <Checkbox
                id={`${id}-${index}`}
                checked={item.done}
                onChange={(event) => setItems(items.map((entry, i) => (i === index ? { ...entry, done: event.target.checked } : entry)))}
              />
              <label htmlFor={`${id}-${index}`} className={item.done ? "flex-1 text-sm text-ink-500 line-through" : "flex-1 text-sm text-ink-900"}>
                {item.text}
              </label>
              <button
                type="button"
                className="grid size-8 shrink-0 place-items-center rounded-md text-ink-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-ink-100 hover:text-ink-900 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                aria-label={`Remove ${item.text}`}
                onClick={() => setItems(items.filter((_, i) => i !== index))}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <Input
          value={draft}
          maxLength={200}
          placeholder="Add an item"
          aria-label="New checklist item"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            add();
          }}
        />
        <button
          type="button"
          onClick={add}
          className="grid size-10 shrink-0 place-items-center rounded-lg text-ink-600 ring-1 ring-line transition-colors ring-inset hover:bg-ink-50 hover:text-ink-950"
          aria-label="Add checklist item"
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
      {error ? (
        <p className="text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
