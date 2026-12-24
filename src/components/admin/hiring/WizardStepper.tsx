import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WizardStepperProps } from "@/types/hiring";

/** The wizard's steps: done ones can be revisited, the current one is marked, later ones wait. */
export function WizardStepper({ steps, current, onPick }: WizardStepperProps) {
  return (
    <ol className="grid gap-2 sm:grid-cols-5" aria-label="Steps">
      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={label}>
            <button
              type="button"
              disabled={!done}
              onClick={() => onPick(index)}
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium ring-1 transition-colors duration-150 ring-inset",
                active ? "bg-accent-500/10 text-ink-950 ring-accent-500/40" : done ? "text-ink-700 ring-line hover:bg-ink-950/[0.04]" : "text-ink-400 ring-line",
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold",
                  active ? "bg-accent-500 text-on-accent" : done ? "bg-success-500/15 text-success-700" : "bg-ink-950/[0.05] text-ink-500",
                )}
                aria-hidden="true"
              >
                {done ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span className="truncate">{label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
