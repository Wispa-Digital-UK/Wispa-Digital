"use client";

import { departmentColors } from "@/config/hiring";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldId } from "@/lib/form-fields";
import { cn } from "@/lib/utils";
import type { DepartmentColorPickerProps } from "@/types/hiring";
import { DEPARTMENT_COLORS } from "@/types/models/hiring";

/** The department's colour as a row of swatches: real radio buttons, so arrow keys move between them. */
export function DepartmentColorPicker({ name, defaultValue, label }: DepartmentColorPickerProps) {
  const error = useFieldError(name);
  const id = fieldId(name);
  return (
    <fieldset aria-describedby={error ? `${id}-desc` : undefined}>
      <legend className="mb-2 text-sm font-medium text-ink-800">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {DEPARTMENT_COLORS.map((color) => (
          <label key={color} className="relative cursor-pointer" title={departmentColors[color].label}>
            <input type="radio" name={name} value={color} defaultChecked={color === defaultValue} className="peer sr-only" />
            <span
              className={cn(
                "block size-8 rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-card transition-shadow duration-150",
                "peer-checked:ring-ink-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent-400",
                departmentColors[color].dot,
              )}
              aria-hidden="true"
            />
            <span className="sr-only">{departmentColors[color].label}</span>
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${id}-desc`} className="mt-1.5 text-xs text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
