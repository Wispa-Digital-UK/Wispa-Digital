"use client";

import { useState, type ReactNode } from "react";
import { useFieldError } from "@/components/admin/AdminForm";
import { FormField } from "@/components/ui/FormField";
import { Input, Select, Switch, Textarea } from "@/components/ui/Input";
import { useIsClient } from "@/hooks/useIsClient";
import { slugify } from "@/lib/utils";

/*
 * Form controls wired to AdminForm's server-side errors. Each renders a
 * named input, so values arrive in the Server Action's FormData.
 */

interface BaseProps {
  name: string;
  label: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
}

function a11y(id: string, error: string | undefined, hint: ReactNode | undefined) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? `${id}-desc` : undefined,
  } as const;
}

export const fieldId = (name: string) => `field-${name.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

interface TextFieldProps extends BaseProps {
  defaultValue?: string | number | null;
  type?: "text" | "email" | "url" | "password" | "number" | "date" | "tel";
  placeholder?: string;
  maxLength?: number;
  autoComplete?: string;
}

export function TextField({ name, label, hint, required, className, defaultValue, type = "text", placeholder, maxLength, autoComplete }: TextFieldProps) {
  const error = useFieldError(name);
  const id = fieldId(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <Input
        {...a11y(id, error, hint)}
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete}
        required={required}
      />
    </FormField>
  );
}

interface TextareaFieldProps extends BaseProps {
  defaultValue?: string | null;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
}

export function TextareaField({ name, label, hint, required, className, defaultValue, rows, maxLength, placeholder }: TextareaFieldProps) {
  const error = useFieldError(name);
  const id = fieldId(name);
  const [length, setLength] = useState(defaultValue?.length ?? 0);
  return (
    <FormField
      label={label}
      htmlFor={id}
      hint={maxLength ? <>{hint ? <>{hint} · </> : null}{length}/{maxLength}</> : hint}
      error={error}
      required={required}
      className={className}
    >
      <Textarea
        {...a11y(id, error, hint || maxLength)}
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ""}
        maxLength={maxLength}
        placeholder={placeholder}
        required={required}
        onChange={(event) => setLength(event.target.value.length)}
      />
    </FormField>
  );
}

interface SelectFieldProps extends BaseProps {
  defaultValue?: string | null;
  options: ReadonlyArray<{ value: string; label: string }>;
  /** Adds an empty first option with this label. */
  emptyLabel?: string;
}

export function SelectField({ name, label, hint, required, className, defaultValue, options, emptyLabel }: SelectFieldProps) {
  const error = useFieldError(name);
  const id = fieldId(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <Select {...a11y(id, error, hint)} name={name} defaultValue={defaultValue ?? ""} required={required}>
        {emptyLabel !== undefined ? <option value="">{emptyLabel}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </FormField>
  );
}

interface SwitchFieldProps {
  name: string;
  label: string;
  description?: string;
  defaultChecked?: boolean;
}

export function SwitchField({ name, label, description, defaultChecked }: SwitchFieldProps) {
  const id = fieldId(name);
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className="cursor-pointer">
        <span className="block text-[13px] font-medium text-ink-800">{label}</span>
        {description ? <span className="mt-0.5 block text-[13px] text-ink-500">{description}</span> : null}
      </label>
      <Switch id={id} name={name} defaultChecked={defaultChecked} className="mt-0.5" />
    </div>
  );
}

interface SlugFieldProps {
  defaultValue?: string;
  /** Name of the input the slug is generated from. */
  source?: string;
  /** URL prefix shown before the slug, e.g. "/services/". */
  prefix: string;
}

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
          {...a11y(id, error, true)}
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
          className="shrink-0 rounded-lg border border-ink-200 bg-white px-3 text-[13px] font-medium text-ink-700 hover:bg-ink-50"
        >
          Generate
        </button>
      </div>
    </FormField>
  );
}

interface DateTimeFieldProps extends BaseProps {
  /** ISO string or null. */
  defaultValue?: string | null;
}

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * datetime-local in the editor's timezone, posted as an ISO string. Remounts
 * after hydration so the server's timezone never leaks into the value.
 */
export function DateTimeField(props: DateTimeFieldProps) {
  const isClient = useIsClient();
  return <DateTimeInput key={isClient ? "client" : "server"} {...props} ready={isClient} />;
}

function DateTimeInput({ name, label, hint, required, className, defaultValue, ready }: DateTimeFieldProps & { ready: boolean }) {
  const error = useFieldError(name);
  const id = fieldId(name);
  const [local, setLocal] = useState(() => (ready ? toLocalInput(defaultValue) : ""));
  const iso = ready ? (local ? new Date(local).toISOString() : "") : (defaultValue ?? "");
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <Input
        {...a11y(id, error, hint)}
        type="datetime-local"
        value={local}
        disabled={!ready}
        onChange={(event) => setLocal(event.target.value)}
      />
      <input type="hidden" name={name} value={iso} />
    </FormField>
  );
}
