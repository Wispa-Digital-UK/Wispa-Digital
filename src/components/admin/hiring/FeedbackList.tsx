import { Star } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { recommendations } from "@/config/hiring";
import { cn } from "@/lib/utils";
import type { FeedbackListProps } from "@/types/hiring";

/** Interviewers' feedback: who, which round, their rating and recommendation, and what they saw. */
export function FeedbackList({ feedback, empty, showInterview = false }: FeedbackListProps) {
  if (!feedback.length) return <p className="text-sm text-ink-500">{empty}</p>;
  return (
    <ul className="grid gap-3">
      {feedback.map((entry) => (
        <li key={entry.id} className="rounded-xl p-4 ring-1 ring-line ring-inset">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-ink-950">{entry.interviewerName ?? "A former team member"}</span>
            {showInterview && entry.interviewTitle ? (
              <span className="text-xs text-ink-500">
                {entry.interviewTitle} · round {entry.round}
              </span>
            ) : null}
            <span className="ml-auto inline-flex items-center gap-0.5" role="img" aria-label={`${entry.rating} out of 5`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} className={cn("size-3.5", star <= entry.rating ? "fill-current text-sun-600" : "text-ink-300")} aria-hidden="true" />
              ))}
            </span>
            <Badge tone={recommendations[entry.recommendation].tone}>{recommendations[entry.recommendation].label}</Badge>
          </div>
          {entry.strengths ? (
            <div className="mt-3">
              <p className="text-[11px] font-semibold tracking-wide text-ink-500 uppercase">Strengths</p>
              <p className="mt-1 text-sm leading-6 whitespace-pre-line text-ink-800">{entry.strengths}</p>
            </div>
          ) : null}
          {entry.concerns ? (
            <div className="mt-3">
              <p className="text-[11px] font-semibold tracking-wide text-ink-500 uppercase">Concerns</p>
              <p className="mt-1 text-sm leading-6 whitespace-pre-line text-ink-800">{entry.concerns}</p>
            </div>
          ) : null}
          <p className="mt-3 text-xs text-ink-400">
            <LocalTime value={entry.updatedAt} format="relative" />
          </p>
        </li>
      ))}
    </ul>
  );
}
