"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { setLeadStageAction } from "@/app/admin/(shell)/leads/actions";
import { leadStages } from "@/config/crm";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import type { LeadStagePickerProps } from "@/types/admin";
import { LEAD_STAGES } from "@/types/models/crm";

/** The lead's sales stage as a row of radio pills; picking one saves it. */
export function LeadStagePicker({ leadId, stage, disabled }: LeadStagePickerProps) {
  const router = useRouter();
  const toast = useToast();
  const [current, setCurrent] = useOptimistic(stage);
  const [pending, startTransition] = useTransition();

  return (
    <fieldset disabled={disabled || pending}>
      <legend className="mb-2 text-xs font-medium text-ink-500">Stage</legend>
      <div className="flex flex-wrap gap-1.5">
        {LEAD_STAGES.map((value) => {
          const config = leadStages[value];
          const active = value === current;
          return (
            <label
              key={value}
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium ring-1 transition-colors duration-150 ring-inset has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-500 has-disabled:cursor-default",
                active ? "bg-teal-400 text-on-accent ring-transparent shadow-[0_0_16px_rgb(45_212_191/0.35)]" : "text-ink-600 ring-ink-950/10 hover:bg-ink-950/[0.05] hover:text-ink-950",
              )}
            >
              <input
                type="radio"
                name={`lead-stage-${leadId}`}
                value={value}
                checked={active}
                className="sr-only"
                onChange={() =>
                  startTransition(async () => {
                    setCurrent(value);
                    const result = await setLeadStageAction(leadId, value);
                    toast(result.ok ? `Moved to ${config.label}.` : result.message, result.ok ? "success" : "error");
                    router.refresh();
                  })
                }
              />
              <span className={cn("size-1.5 rounded-full", active ? "bg-on-accent" : config.dot)} aria-hidden="true" />
              {config.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
