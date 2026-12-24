"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { setHiringProgressAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { Select } from "@/components/ui/Select";
import { hiringProgressSteps } from "@/config/hiring";
import type { HiringProgressSelectProps } from "@/types/hiring";
import { HIRING_PROGRESS, type HiringProgress } from "@/types/models/hiring";

/** Where a selected candidate is on the road to starting; picking a step saves it. */
export function HiringProgressSelect({ applicationId, progress, disabled }: HiringProgressSelectProps) {
  const router = useRouter();
  const [current, setCurrent] = useOptimistic<HiringProgress>(progress ?? "selected");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="grid gap-1">
      <label htmlFor={`progress-${applicationId}`} className="sr-only">
        Hiring progress
      </label>
      <Select
        id={`progress-${applicationId}`}
        value={current}
        disabled={disabled || pending}
        className="h-9 min-w-40"
        onChange={(event) => {
          const next = event.target.value as HiringProgress;
          startTransition(async () => {
            setCurrent(next);
            const result = await setHiringProgressAction(applicationId, next);
            setError(result.ok ? null : result.message);
            router.refresh();
          });
        }}
      >
        {HIRING_PROGRESS.map((step) => (
          <option key={step} value={step}>
            {hiringProgressSteps[step].label}
          </option>
        ))}
      </Select>
      {error ? (
        <span className="text-xs text-danger-600" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
