"use client";

import { atsStages } from "@/config/ats";
import { useApplicantStage } from "@/hooks/useApplicantStage";
import { cn } from "@/lib/utils";
import type { StagePillsProps } from "@/types/admin";

/** Some stages as radio pills; picking one moves the applicant there. */
export function StagePills({ name, stages }: StagePillsProps) {
  const { status, move } = useApplicantStage();
  return (
    <div className="flex flex-wrap gap-1.5">
      {stages.map((value) => {
        const active = value === status;
        return (
          <label
            key={value}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium ring-1 transition-colors duration-150 ring-inset has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-500",
              active ? "pill-active" : "pill-idle",
            )}
          >
            <input type="radio" name={name} value={value} checked={active} className="sr-only" onChange={() => move(value)} />
            <span className={cn("size-1.5 rounded-full", active ? "bg-on-accent" : atsStages[value].dot)} aria-hidden="true" />
            {atsStages[value].label}
          </label>
        );
      })}
    </div>
  );
}
