"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { setApplicationSourceAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { Select } from "@/components/ui/Select";
import { applicationSources } from "@/config/hiring";
import { useToast } from "@/hooks/useToast";
import type { SourceSelectProps } from "@/types/hiring";
import { APPLICATION_SOURCES, type ApplicationSource } from "@/types/models/hiring";

/** Where the applicant came from; changing it saves at once. */
export function SourceSelect({ applicationId, source, disabled }: SourceSelectProps) {
  const router = useRouter();
  const toast = useToast();
  const [current, setCurrent] = useOptimistic(source);
  const [pending, startTransition] = useTransition();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={`source-${applicationId}`} className="text-xs font-medium text-ink-500">
        Source
      </label>
      <Select
        id={`source-${applicationId}`}
        value={current}
        disabled={disabled || pending}
        className="h-9"
        onChange={(event) => {
          const next = event.target.value as ApplicationSource;
          startTransition(async () => {
            setCurrent(next);
            const result = await setApplicationSourceAction(applicationId, next);
            if (!result.ok) toast(result.message, "error");
            router.refresh();
          });
        }}
      >
        {APPLICATION_SOURCES.map((value) => (
          <option key={value} value={value}>
            {applicationSources[value]}
          </option>
        ))}
      </Select>
    </div>
  );
}
