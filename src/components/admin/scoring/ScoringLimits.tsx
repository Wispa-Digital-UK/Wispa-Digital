"use client";

import { MoreOptions } from "@/components/admin/MoreOptions";
import { FormSection } from "@/components/admin/FormSection";
import { NumberInput } from "@/components/admin/scoring/NumberInput";
import type { ScoringLimitsProps } from "@/types/scoring";

/** Where each suggestion starts. */
export function ScoringLimits({ setup, change, disabled }: ScoringLimitsProps) {
  const set = (values: Extract<Parameters<typeof change>[0], { type: "limits" }>["values"]) => change({ type: "limits", values });
  return (
    <FormSection title="Limits" description="What a score suggests. Between the two is the waitlist; under Hold is a suggested reject.">
      <div className="grid gap-4 sm:grid-cols-3">
        <NumberInput id="accept-from" label="Accept from" value={setup.acceptFrom} max={100} disabled={disabled} onChange={(value) => set({ acceptFrom: value ?? 0 })} />
        <NumberInput id="hold-from" label="Hold from" value={setup.holdFrom} max={100} disabled={disabled} onChange={(value) => set({ holdFrom: value ?? 0 })} />
        <NumberInput
          id="max-years"
          label="Maximum experience in years"
          value={setup.maxYears}
          max={50}
          disabled={disabled}
          placeholder="No maximum"
          hint="Optional. Students are never over it."
          onChange={(maxYears) => set({ maxYears })}
        />
      </div>
      <MoreOptions label="Advanced">
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberInput
            id="listed-credit"
            label="Credit for a skill that is only listed (%)"
            value={setup.listedCredit}
            max={100}
            disabled={disabled}
            hint="For skills with “Give less credit” switched on."
            onChange={(value) => set({ listedCredit: value ?? 0 })}
          />
          <NumberInput
            id="accept-match"
            label="Question an Accept under"
            value={setup.acceptMatch}
            max={100}
            disabled={disabled}
            hint="Second check, out of 100: how close the CV’s skills are to the job text."
            onChange={(value) => set({ acceptMatch: value ?? 0 })}
          />
          <NumberInput
            id="reject-match"
            label="Question a Reject from"
            value={setup.rejectMatch}
            max={100}
            disabled={disabled}
            hint="Second check, out of 100. HR is asked to read these CVs themselves."
            onChange={(value) => set({ rejectMatch: value ?? 0 })}
          />
        </div>
      </MoreOptions>
    </FormSection>
  );
}
