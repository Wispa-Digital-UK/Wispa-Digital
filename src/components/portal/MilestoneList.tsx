import { CheckCircle2, Circle, CircleDot } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { MilestoneListProps } from "@/types/portal";
import { LocalTime } from "@/components/ui/LocalTime";

/** A project's steps in order: done ones ticked, the next one marked, each with what it covers and its date. */
export function MilestoneList({ milestones }: MilestoneListProps) {
  if (milestones.length === 0) {
    return <EmptyState title="No milestones yet" description="The steps of this project will show here as we plan them." />;
  }
  const next = milestones.find((milestone) => !milestone.completedAt)?.id;
  return (
    <ol className="space-y-1 px-5 py-4">
      {milestones.map((milestone) => {
        const done = Boolean(milestone.completedAt);
        const Icon = done ? CheckCircle2 : milestone.id === next ? CircleDot : Circle;
        return (
          <li key={milestone.id} className="flex items-start gap-3 py-1.5">
            <Icon className={cn("mt-0.5 size-[18px] shrink-0", done ? "text-success-600" : milestone.id === next ? "text-accent-600" : "text-ink-300")} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className={cn("text-[14px]", done ? "text-ink-600" : "font-medium text-ink-950")}>
                {milestone.title}
                <span className="sr-only">{done ? " (done)" : milestone.id === next ? " (next)" : ""}</span>
              </p>
              {milestone.description ? <p className="mt-0.5 text-[13px] whitespace-pre-line text-ink-600">{milestone.description}</p> : null}
              <p className="text-xs text-ink-500">
                {done ? <>Done <LocalTime value={milestone.completedAt} format="date" /></> : milestone.dueDate ? `Due ${formatDate(milestone.dueDate)}` : "Date to be agreed"}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
