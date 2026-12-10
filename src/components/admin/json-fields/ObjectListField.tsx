"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/admin/IconButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useFieldErrors } from "@/hooks/useFieldErrors";
import { blankRow } from "@/lib/form-fields";
import type { ObjectListFieldProps } from "@/types/admin";

/** Small table editor for arrays of flat objects (metrics, social links). */
export function ObjectListField({ name, label, hint, className, columns, defaultValue, addLabel = "Add row", max = 12 }: ObjectListFieldProps) {
  const [rows, setRows] = useState(defaultValue);
  const errors = useFieldErrors(name);
  const topError = errors[name]?.[0];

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
        <Button variant="secondary" size="sm" className="mt-2" onClick={() => setRows((current) => [...current, blankRow(columns)])}>
          <Plus aria-hidden="true" /> {addLabel}
        </Button>
      ) : null}
      {topError ? <p className="mt-1.5 text-[13px] text-danger-600" role="alert">{topError}</p> : null}
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
    </fieldset>
  );
}
