import { CheckCircle2, Hourglass, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalTime } from "@/components/ui/LocalTime";
import { dueLabel, dueSoon, milestoneStage } from "@/lib/portal-story";
import { cn } from "@/lib/utils";
import type { MilestoneStage, MilestoneTimelineProps } from "@/types/portal";
import type { BadgeTone } from "@/types/ui";

const stages: Record<MilestoneStage, { label: string; tone: BadgeTone; icon: typeof CheckCircle2; dot: string }> = {
  done: { label: "Done", tone: "success", icon: CheckCircle2, dot: "bg-success-50 text-success-600 ring-success-600/30" },
  current: { label: "In progress", tone: "accent", icon: RefreshCw, dot: "bg-accent-500/10 text-accent-600 ring-accent-400/50" },
  upcoming: { label: "Coming up", tone: "neutral", icon: Hourglass, dot: "bg-card text-ink-400 ring-line" },
};

/** The project's milestones top to bottom on a line: finished ones ticked, the one in hand marked, each with what it covers and its date. */
export function MilestoneTimeline({ milestones }: MilestoneTimelineProps) {
  if (!milestones.length) {
    return <EmptyState title="No milestones yet" description="The steps of this project will show here as soon as we've planned them." />;
  }
  const currentId = milestones.find((milestone) => !milestone.completedAt)?.id ?? null;
  return (
    <ol className="px-5 py-5">
      {milestones.map((milestone, index) => {
        const stage = milestoneStage(milestone, currentId);
        const { label, tone, icon: Icon, dot } = stages[stage];
        const last = index === milestones.length - 1;
        return (
          <li key={milestone.id} className={cn("relative flex gap-4", !last && "pb-6")}>
            {last ? null : (
              <span className={cn("absolute top-9 bottom-0 left-[17px] w-0.5 rounded-full", stage === "done" ? "bg-success-600/40" : "bg-line")} aria-hidden="true" />
            )}
            <span className={cn("relative grid size-9 shrink-0 place-items-center rounded-full ring-2", dot)} aria-hidden="true">
              <Icon className="size-[18px]" />
            </span>
            <div className={cn("min-w-0 flex-1 pt-1.5", stage === "current" && "rounded-xl border border-accent-400/30 bg-accent-500/5 px-4 pt-3 pb-3.5")}>
              <div className="flex flex-wrap items-center gap-2">
                <p className={cn("text-[14px]", stage === "done" ? "text-ink-700" : "font-semibold text-ink-950")}>{milestone.title}</p>
                <Badge tone={tone}>{label}</Badge>
              </div>
              {milestone.description ? <p className="mt-1 text-[13px] leading-6 whitespace-pre-line text-ink-600">{milestone.description}</p> : null}
              <p className={cn("mt-1 text-xs", stage !== "done" && milestone.dueDate && dueSoon(milestone.dueDate) ? "font-medium text-warning-700" : "text-ink-500")}>
                {stage === "done" ? (
                  <>
                    Finished <LocalTime value={milestone.completedAt} format="date" />
                  </>
                ) : milestone.dueDate ? (
                  dueLabel(milestone.dueDate)
                ) : (
                  "Date to be agreed"
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
