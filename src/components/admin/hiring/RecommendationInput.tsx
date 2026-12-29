"use client";

import { useState } from "react";
import { recommendationHints, recommendations } from "@/config/hiring";
import { useFieldError } from "@/hooks/useFieldError";
import type { RecommendationInputProps } from "@/types/hiring";
import { RECOMMENDATION_CHOICES } from "@/types/models/hiring";

/** Proceed, Hire or Reject, each with what it means. */
export function RecommendationInput({ defaultValue }: RecommendationInputProps) {
  const [value, setValue] = useState(defaultValue);
  const error = useFieldError("recommendation");
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium text-ink-800">
        Recommendation
        <span className="ml-0.5 text-danger-600" aria-hidden="true">
          *
        </span>
      </legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {RECOMMENDATION_CHOICES.map((choice) => (
          <label
            key={choice}
            className="flex cursor-pointer items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm ring-1 ring-line ring-inset has-checked:bg-accent-500/[0.06] has-checked:ring-accent-500/40 has-focus-visible:outline-2 has-focus-visible:outline-accent-500"
          >
            <input type="radio" name="recommendation" value={choice} checked={value === choice} onChange={() => setValue(choice)} className="mt-0.5 accent-accent-600" />
            <span>
              <span className="block font-medium text-ink-900">{recommendations[choice].label}</span>
              <span className="block text-xs text-ink-500">{recommendationHints[choice]}</span>
            </span>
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
