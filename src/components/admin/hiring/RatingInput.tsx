"use client";

import { useState } from "react";
import { useFieldError } from "@/hooks/useFieldError";
import type { RatingInputProps } from "@/types/hiring";

const POINTS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

/** A rating from 1 to 5 in half points: big radio buttons, so it is quick to tap and works from the keyboard. */
export function RatingInput({ name, label, defaultValue }: RatingInputProps) {
  const [value, setValue] = useState(defaultValue);
  const error = useFieldError(name);
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium text-ink-800">
        {label}
        <span className="ml-0.5 text-danger-600" aria-hidden="true">
          *
        </span>
      </legend>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-9">
        {POINTS.map((point) => (
          <label
            key={point}
            className="grid h-10 cursor-pointer place-items-center rounded-lg text-sm text-ink-700 tabular-nums ring-1 ring-line ring-inset has-checked:bg-accent-600 has-checked:font-semibold has-checked:text-white has-checked:ring-accent-600 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-500"
          >
            <input type="radio" name={name} value={point} checked={value === point} onChange={() => setValue(point)} aria-label={`${point} out of 5`} className="sr-only" />
            {point}
          </label>
        ))}
      </div>
      {error ? (
        <p className="mt-1 text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
