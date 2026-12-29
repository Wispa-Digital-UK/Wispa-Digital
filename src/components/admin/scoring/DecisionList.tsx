import { StageChip } from "@/components/admin/ats/StageChip";
import { SuggestionBadge } from "@/components/admin/scoring/SuggestionBadge";
import { LocalTime } from "@/components/ui/LocalTime";
import { ShowMoreList } from "@/components/ui/ShowMoreList";
import { decisionKinds } from "@/config/scoring";
import type { DecisionListProps } from "@/types/scoring";

/** Every move, newest first: who, when, what was suggested then, and why. */
export function DecisionList({ decisions }: DecisionListProps) {
  return (
    <ShowMoreList
      className="grid gap-4"
      noun="moves"
      items={decisions.map((decision) => (
        <li key={decision.id} className="grid gap-1.5 text-sm">
          <span className="flex flex-wrap items-center gap-1.5">
            <StageChip status={decision.from} />
            <span className="text-ink-400" aria-hidden="true">
              →
            </span>
            <span className="sr-only">to</span>
            <StageChip status={decision.to} />
            {decision.against ? <span className="text-xs font-medium text-warning-700">Against the suggestion</span> : null}
          </span>
          {decision.reason ? <span className="whitespace-pre-line text-ink-800">{decision.reason}</span> : null}
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-ink-500">
            {decisionKinds[decision.kind]} by {decision.byName}, <LocalTime value={decision.at} />
            {decision.suggestion ? <SuggestionBadge suggestion={decision.suggestion} className="h-5" /> : null}
          </span>
        </li>
      ))}
    />
  );
}
