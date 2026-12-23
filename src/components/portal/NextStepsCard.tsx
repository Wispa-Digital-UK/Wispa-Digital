import { CalendarClock, PartyPopper, Sparkles } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { buttonClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { NextStepsCardProps } from "@/types/portal";

/** What the client could do next, most pressing first, each with its button; "All caught up" when nothing waits for them. */
export function NextStepsCard({ steps }: NextStepsCardProps) {
  return (
    <Card className={cn(steps.length && "border-accent-400/30")}>
      <CardHeader title="What's next for you" description={steps.length ? "A few things would help us keep moving." : undefined} />
      {steps.length ? (
        <ul className="divide-y divide-line">
          {steps.map((step) => {
            const Icon = step.tone === "warning" ? CalendarClock : Sparkles;
            return (
              <li key={`${step.href}-${step.title}`} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl",
                    step.tone === "warning" ? "bg-warning-50 text-warning-700" : "bg-accent-500/10 text-accent-600",
                  )}
                  aria-hidden="true"
                >
                  <Icon className="size-4.5" />
                </span>
                <div className="min-w-48 flex-1">
                  <p className="text-[14px] font-semibold text-ink-950">{step.title}</p>
                  <p className="mt-0.5 text-[13px] text-ink-500">{step.detail}</p>
                </div>
                <Link href={step.href} className={cn(buttonClasses(step.tone === "warning" ? "secondary" : "primary"), "max-sm:w-full")}>
                  {step.cta}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex items-center gap-4 px-5 py-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-success-50 text-success-600" aria-hidden="true">
            <PartyPopper className="size-5" />
          </span>
          <div>
            <p className="font-display text-[16px] font-semibold text-ink-950">All caught up 🎉</p>
            <p className="mt-0.5 text-[13px] leading-5 text-ink-500">Nothing needs you right now. We&rsquo;ll let you know as soon as something does.</p>
          </div>
        </div>
      )}
    </Card>
  );
}
