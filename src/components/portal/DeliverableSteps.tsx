import { Check } from "lucide-react";
import { deliverableStepLabels } from "@/config/portal";
import { deliverableStep } from "@/lib/portal-story";
import { cn } from "@/lib/utils";
import type { DeliverableStepsProps } from "@/types/portal";

/**
 * A deliverable's journey in three steps: we make it, you review it, approved. Changes the client asked for send it
 * back to the first step, in amber. On a narrow card only the current step keeps its name.
 */
export function DeliverableSteps({ status }: DeliverableStepsProps) {
  const current = deliverableStep(status);
  const finished = status === "approved";
  const changing = status === "changes_requested";
  return (
    <ol className="flex items-center" aria-label="Where it stands">
      {deliverableStepLabels.map((label, index) => {
        const done = index < current || finished;
        const active = index === current && !finished;
        return (
          <li key={label} className={cn("flex items-center", index > 0 && "flex-1")} aria-current={active ? "step" : undefined}>
            {index > 0 ? <span className={cn("mx-2 h-0.5 min-w-4 flex-1 rounded-full", index <= current ? "bg-success-500/60" : "bg-ink-200")} aria-hidden="true" /> : null}
            <span className="flex items-center gap-1.5">
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-semibold tabular-nums",
                  done && "bg-success-500 text-night",
                  active && (changing ? "bg-warning-500 text-night ring-4 ring-warning-500/20" : "bg-accent-400 text-on-accent ring-4 ring-accent-400/20"),
                  !done && !active && "bg-ink-100 text-ink-500 ring-1 ring-line",
                )}
                aria-hidden="true"
              >
                {done ? <Check className="size-3" strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={cn(
                  "text-xs whitespace-nowrap",
                  active ? "font-semibold text-ink-950" : cn("sr-only @sm:not-sr-only", done ? "text-ink-700" : "text-ink-500"),
                )}
              >
                {active && changing ? "Making your changes" : label}
                {done ? <span className="sr-only"> (done)</span> : null}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
