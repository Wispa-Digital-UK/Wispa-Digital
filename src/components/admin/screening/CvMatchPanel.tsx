import { AllowCheckButton } from "@/components/admin/screening/AllowCheckButton";
import { CvResult } from "@/components/admin/screening/CvResult";
import { MatchDecision } from "@/components/admin/screening/MatchDecision";
import { MatchHistory } from "@/components/admin/screening/MatchHistory";
import { MatchNotice } from "@/components/admin/screening/MatchNotice";
import { MatchScore } from "@/components/admin/screening/MatchScore";
import { ScoreWatch } from "@/components/admin/screening/ScoreWatch";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { isChecking, scoreBand } from "@/lib/cv-match";
import type { CvMatchPanelProps } from "@/types/screening";

/** Why there is nothing to show yet, in one line. */
const emptyReason = ({ match }: Pick<CvMatchPanelProps, "match">) => {
  if (!match.jobId) return "This is a general application, so there is no job to compare the CV with.";
  if (!match.allowed) return "Their CV isn’t checked automatically: they applied without being told about it, or asked not to be.";
  if (!match.enabled) return "CV screening is switched off for this job.";
  return "This CV hasn’t been checked.";
};

/** Everything about how a CV compares with the job, for the drawer and the profile. It advises; people decide. */
export function CvMatchPanel({ applicationId, match, canEdit }: CvMatchPanelProps) {
  const [current] = match.screenings;
  const { task } = match;
  const checking = isChecking(task);
  const band = current && current.score !== null ? scoreBand(current.score) : null;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        {current ? (
          <div className="flex items-center gap-4">
            <MatchScore score={current.score} size="lg" />
            <div className="grid justify-items-start gap-1.5">
              {band ? <Badge tone={band.tone}>{band.label}</Badge> : <Badge tone="warning">No score</Badge>}
              <p className="text-xs leading-5 text-ink-500">
                Checked <LocalTime value={current.createdAt} />. This job recommends from {match.recommendedScore}%.
              </p>
            </div>
          </div>
        ) : task ? null : (
          <div className="grid max-w-md justify-items-start gap-3">
            <p className="text-sm leading-6 text-ink-600">{emptyReason({ match })}</p>
            {canEdit && match.jobId && !match.allowed ? <AllowCheckButton applicationId={applicationId} /> : null}
          </div>
        )}
        {canEdit ? <MatchDecision applicationId={applicationId} match={match} /> : null}
      </div>

      {checking ? <ScoreWatch applicationId={applicationId} /> : null}
      {match.override ? (
        <MatchNotice tone="info">
          {match.override === "include" ? "Added to Recommended" : "Kept out of Recommended"}
          {match.overrideByName ? ` by ${match.overrideByName}` : ""}
          {match.overrideAt ? (
            <>
              , <LocalTime value={match.overrideAt} />
            </>
          ) : null}
          .
        </MatchNotice>
      ) : null}
      {task && !checking ? <MatchNotice tone="warning">Needs Review. {task.error}</MatchNotice> : null}
      {current?.needsReview ? <MatchNotice tone="warning">Needs Review. {current.reviewReasons.join(" ")}</MatchNotice> : null}
      {match.outdated && !checking ? <MatchNotice tone="info">The job’s requirements changed after this check. Recheck the CV to compare it with the new ones.</MatchNotice> : null}

      {current ? <CvResult screening={current} weights={match.weights} /> : null}
      {match.screenings.length ? <MatchHistory screenings={match.screenings} /> : null}
    </div>
  );
}
