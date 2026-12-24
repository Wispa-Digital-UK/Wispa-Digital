"use client";

import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { screeningParts } from "@/config/screening";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldId } from "@/lib/form-fields";
import { weightTotal } from "@/lib/screening";
import { cn } from "@/lib/utils";
import type { ScreeningWeightsProps } from "@/types/hiring";
import { SCREENING_PARTS } from "@/types/models/hiring";

/** How much each part of a CV match counts, with a running total: it has to be exactly 100 to save. */
export function ScreeningWeights({ initial }: ScreeningWeightsProps) {
  const [weights, setWeights] = useState(initial);
  const error = useFieldError("screeningWeights");
  const total = weightTotal(weights);
  const balanced = total === 100;

  return (
    <fieldset className="space-y-3">
      <legend className="text-[13px] font-medium text-ink-800">What counts most</legend>
      {SCREENING_PARTS.map((part) => {
        const { label, field } = screeningParts[part];
        const id = fieldId(field);
        return (
          <div key={part} className="flex items-center justify-between gap-3">
            <label htmlFor={id} className="text-[13px] text-ink-700">
              {label}
            </label>
            <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-ink-500">
              <Input
                id={id}
                name={field}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={Number.isNaN(weights[part]) ? "" : weights[part]}
                onChange={(event) => setWeights({ ...weights, [part]: event.target.valueAsNumber })}
                aria-invalid={error && !balanced ? true : undefined}
                aria-describedby="screening-weight-total"
                className="w-20 text-right tabular-nums"
              />
              %
            </span>
          </div>
        );
      })}
      <p id="screening-weight-total" role="status" className={cn("text-[13px]", balanced ? "text-ink-500" : "text-danger-600")}>
        {balanced ? "Total 100%." : `Total ${Number.isNaN(total) ? "–" : `${total}%`}. It has to be exactly 100%.`} Parts with nothing to look for are left out and the
        rest share their weight.
      </p>
    </fieldset>
  );
}
