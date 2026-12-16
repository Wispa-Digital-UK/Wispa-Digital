import type { ReactNode } from "react";
import type { ColumnSpec } from "@/types/admin";
import type { SelectOption } from "@/types/common";
import type { EntityOption } from "@/types/services";

/** DOM id for a field name; dotted paths like `hero.items.0.label` are allowed. */
export const fieldId = (name: string) => `field-${name.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

/** id and aria wiring that points a control at FormField's hint/error line (`${id}-desc`). */
export function fieldA11y(id: string, error: string | undefined, hint: ReactNode | undefined) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? `${id}-desc` : undefined,
  } as const;
}

/** ISO string as a datetime-local value in the browser's timezone. */
export function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** New ObjectListField row: selects start on their first option, inputs empty. */
export function blankRow(columns: ColumnSpec[]): Record<string, string> {
  return Object.fromEntries(columns.map((column) => [column.key, column.options?.[0]?.value ?? ""]));
}

/** Records (authors, case studies) as select options. */
export function toSelectOptions(records: EntityOption[]): SelectOption[] {
  return records.map((record) => ({ value: record.id, label: record.label }));
}

/** A label map such as `leadSourceLabels` as select options, in its own order. */
export function labelOptions(labels: Record<string, string>): SelectOption[] {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}
