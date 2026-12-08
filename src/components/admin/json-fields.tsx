"use client";

import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useFieldError, useFieldErrors } from "@/components/admin/AdminForm";
import { fieldId } from "@/components/admin/fields";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input, Select } from "@/components/ui/Input";
import { mediaToImageRef } from "@/models/system";
import type { ImageRef } from "@/types/content";

/*
 * Fields whose value is structured data. Each keeps state locally and posts
 * it as JSON in a hidden input; the server parses it with Zod.
 */

interface JsonFieldBase {
  name: string;
  label: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
}

/** First error at `name` or any nested path below it. */
function useAnyError(name: string): string | undefined {
  const direct = useFieldError(name);
  const nested = useFieldErrors(name);
  return direct ?? Object.values(nested).find(Boolean)?.[0];
}

export function ImageField({ name, label, hint, required, className, defaultValue }: JsonFieldBase & { defaultValue: ImageRef | null }) {
  const [value, setValue] = useState(defaultValue);
  const error = useAnyError(name);
  const id = fieldId(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <ImagePicker id={id} value={value} onChange={setValue} invalid={Boolean(error)} />
      <input type="hidden" name={name} value={value ? JSON.stringify(value) : ""} />
    </FormField>
  );
}

export function GalleryField({ name, label, hint, className, defaultValue }: JsonFieldBase & { defaultValue: ImageRef[] }) {
  const [images, setImages] = useState(defaultValue);
  const [pickerOpen, setPickerOpen] = useState(false);
  const error = useAnyError(name);

  const move = (index: number, delta: number) =>
    setImages((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });

  return (
    <fieldset className={className}>
      <legend className="text-[13px] font-medium text-ink-800">{label}</legend>
      {hint ? <p className="mt-0.5 text-[13px] text-ink-500">{hint}</p> : null}
      <ul className="mt-2 grid gap-3 sm:grid-cols-2">
        {images.map((image, index) => (
          <li key={`${image.src}-${index}`} className="flex gap-2.5 rounded-lg border border-ink-200 bg-white p-2">
            <MediaThumb src={image.src} alt={image.alt} className="size-16 shrink-0" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Input
                value={image.alt}
                aria-label={`Alt text for image ${index + 1}`}
                placeholder="Alt text"
                onChange={(event) =>
                  setImages((current) => current.map((img, i) => (i === index ? { ...img, alt: event.target.value } : img)))
                }
                className="h-8 text-[13px]"
              />
              <div className="flex gap-1">
                <IconButton label="Move left" disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowUp className="-rotate-90" />
                </IconButton>
                <IconButton label="Move right" disabled={index === images.length - 1} onClick={() => move(index, 1)}>
                  <ArrowDown className="-rotate-90" />
                </IconButton>
                <IconButton label="Remove image" onClick={() => setImages((current) => current.filter((_, i) => i !== index))}>
                  <Trash2 />
                </IconButton>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Button variant="secondary" size="sm" className="mt-3" onClick={() => setPickerOpen(true)}>
        <Plus aria-hidden="true" /> Add images
      </Button>
      {error ? <p className="mt-1.5 text-[13px] text-danger-600" role="alert">{error}</p> : null}
      <input type="hidden" name={name} value={JSON.stringify(images)} />
      <MediaPicker
        multiple
        title="Add gallery images"
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(items) => setImages((current) => [...current, ...items.map(mediaToImageRef)])}
      />
    </fieldset>
  );
}

export function TagsField({
  name,
  label,
  hint,
  className,
  defaultValue,
  placeholder = "Type and press Enter",
}: JsonFieldBase & { defaultValue: string[]; placeholder?: string }) {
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
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2 py-1.5 focus-within:border-accent-500 focus-within:ring-3 focus-within:ring-accent-500/20">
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
          id={id}
          value={draft}
          placeholder={tags.length === 0 ? placeholder : ""}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-desc`}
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

export interface ColumnSpec {
  key: string;
  label: string;
  placeholder?: string;
  options?: ReadonlyArray<{ value: string; label: string }>;
  width?: string;
}

/** Small table editor for arrays of flat objects (metrics, social links). */
export function ObjectListField({
  name,
  label,
  hint,
  className,
  columns,
  defaultValue,
  addLabel = "Add row",
  max = 12,
}: JsonFieldBase & {
  columns: ColumnSpec[];
  defaultValue: Array<Record<string, string>>;
  addLabel?: string;
  max?: number;
}) {
  const [rows, setRows] = useState(defaultValue);
  const errors = useFieldErrors(name);
  const topError = errors[name]?.[0];
  const blank = () => Object.fromEntries(columns.map((column) => [column.key, column.options?.[0]?.value ?? ""]));

  return (
    <fieldset className={className}>
      <legend className="text-[13px] font-medium text-ink-800">{label}</legend>
      {hint ? <p className="mt-0.5 text-[13px] text-ink-500">{hint}</p> : null}
      <div className="mt-2 space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="flex items-start gap-2">
            {columns.map((column) => {
              const cellError = errors[`${name}.${index}.${column.key}`]?.[0];
              const common = {
                "aria-label": `${column.label} ${index + 1}`,
                "aria-invalid": cellError ? true : undefined,
                title: cellError,
              } as const;
              const update = (value: string) =>
                setRows((current) => current.map((r, i) => (i === index ? { ...r, [column.key]: value } : r)));
              return (
                <div key={column.key} className={column.width ?? "flex-1"}>
                  {column.options ? (
                    <Select {...common} value={row[column.key] ?? ""} onChange={(event) => update(event.target.value)}>
                      {column.options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input {...common} value={row[column.key] ?? ""} placeholder={column.placeholder ?? column.label} onChange={(event) => update(event.target.value)} />
                  )}
                  {cellError ? <p className="mt-1 text-xs text-danger-600">{cellError}</p> : null}
                </div>
              );
            })}
            <IconButton label={`Remove row ${index + 1}`} onClick={() => setRows((current) => current.filter((_, i) => i !== index))} className="mt-1.5">
              <Trash2 />
            </IconButton>
          </div>
        ))}
      </div>
      {rows.length < max ? (
        <Button variant="secondary" size="sm" className="mt-2" onClick={() => setRows((current) => [...current, blank()])}>
          <Plus aria-hidden="true" /> {addLabel}
        </Button>
      ) : null}
      {topError ? <p className="mt-1.5 text-[13px] text-danger-600" role="alert">{topError}</p> : null}
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
    </fieldset>
  );
}

export function IconButton({
  label,
  onClick,
  disabled,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`grid size-7 place-items-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-900 disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-4 ${className ?? ""}`}
    >
      {children}
    </button>
  );
}
