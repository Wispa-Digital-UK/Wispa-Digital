import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { feedbackRatings, recommendations } from "@/config/hiring";
import { feedbackComments } from "@/lib/feedback";
import type { FeedbackListProps } from "@/types/hiring";
import { FEEDBACK_RATINGS } from "@/types/models/hiring";

/** Interviewers' feedback: who, which round, their ratings and recommendation, and what they wrote. */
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
            <span className="ml-auto text-sm font-semibold text-ink-900 tabular-nums">
              {entry.rating} <span className="font-normal text-ink-500">out of 5</span>
            </span>
            <Badge tone={recommendations[entry.recommendation].tone}>{recommendations[entry.recommendation].label}</Badge>
          </div>
          {entry.ratings ? (
            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
              {FEEDBACK_RATINGS.map((name) => (
                <div key={name} className="flex gap-1.5">
                  <dt className="text-ink-500">{feedbackRatings[name]}</dt>
                  <dd className="font-medium text-ink-900 tabular-nums">{entry.ratings?.[name]}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {feedbackComments(entry) ? <p className="mt-3 text-sm leading-6 whitespace-pre-line text-ink-800">{feedbackComments(entry)}</p> : null}
          <p className="mt-3 text-xs text-ink-400">
            <LocalTime value={entry.updatedAt} format="relative" />
          </p>
        </li>
      ))}
    </ul>
  );
}
