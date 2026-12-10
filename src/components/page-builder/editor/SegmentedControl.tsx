"use client";

import { cn } from "@/lib/utils";
import type { SegmentedControlProps } from "@/types/editor";

/** A small set of mutually exclusive options, shown as one pill-shaped control. */
export function SegmentedControl<T extends string>({ label, value, options, onChange }: SegmentedControlProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg bg-ink-100 p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-7 rounded-md px-3 text-xs font-medium transition-all duration-150",
            value === option.value ? "bg-card text-ink-950 shadow-sm" : "text-ink-500 hover:text-ink-900",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
