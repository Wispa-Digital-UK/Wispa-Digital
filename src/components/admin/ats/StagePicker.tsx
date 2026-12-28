"use client";

import { atsStages } from "@/config/ats";
import { useApplicantStage } from "@/hooks/useApplicantStage";
import { cn } from "@/lib/utils";
import type { StagePickerProps } from "@/types/admin";
import { APPLICATION_STATUSES } from "@/types/models/inbox";

/** The applicant's hiring stage as a row of radio pills; picking one saves it. */
export function StagePicker({ applicationId }: StagePickerProps) {
  const { status, pending, error, move } = useApplicantStage();

  return (
    <fieldset disabled={pending}>
      <legend className="mb-2 text-xs font-medium text-ink-500">Stage</legend>
      <div className="flex flex-wrap gap-1.5">
        {APPLICATION_STATUSES.map((value) => {
          const stage = atsStages[value];
          const active = value === status;
          return (
            <label
              key={value}
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium ring-1 transition-colors duration-150 ring-inset has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-500",
                active ? "bg-teal-400 text-on-accent ring-transparent shadow-[0_0_16px_rgb(45_212_191/0.35)]" : "text-ink-600 ring-ink-950/10 hover:bg-ink-950/[0.05] hover:text-ink-950",
              )}
            >
              <input
                type="radio"
                name={`stage-${applicationId}`}
                value={value}
                checked={active}
                className="sr-only"
                onChange={() => move(value)}
              />
              <span className={cn("size-1.5 rounded-full", active ? "bg-on-accent" : stage.dot)} aria-hidden="true" />
              {stage.label}
            </label>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger-600">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
