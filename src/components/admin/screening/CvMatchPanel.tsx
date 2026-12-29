import { AllowCheckButton } from "@/components/admin/screening/AllowCheckButton";
import { BetterJobNotice } from "@/components/admin/screening/BetterJobNotice";
import { CvResult } from "@/components/admin/screening/CvResult";
import { MatchDecision } from "@/components/admin/screening/MatchDecision";
import { MatchHistory } from "@/components/admin/screening/MatchHistory";
import { MatchNotice } from "@/components/admin/screening/MatchNotice";
import { ScoreWatch } from "@/components/admin/screening/ScoreWatch";
import { ScorePanel } from "@/components/admin/scoring/ScorePanel";
import { LocalTime } from "@/components/ui/LocalTime";
import { CHECKS_DISAGREE } from "@/config/screening";
import { isChecking } from "@/lib/cv-match";
import type { CvMatchPanelProps } from "@/types/screening";

/** Why there is nothing to show yet, in one line. */
const emptyReason = ({ match }: Pick<CvMatchPanelProps, "match">) => {
  if (!match.jobId) return "This is a general application, so there is no job to compare the CV with.";
  if (!match.allowed) return "Their CV isn’t checked automatically: they applied without being told about it, or asked not to be.";
  if (!match.enabled) return "CVs for this job aren’t checked: its scoring setup isn’t approved, or the check is switched off.";
  return "This CV hasn’t been checked.";
};

/** What the check found in a CV, for the drawer and the profile. The decision has its own box. */
export function CvMatchPanel({ applicationId, name, match, canEdit, canDecide }: CvMatchPanelProps) {
  const [current] = match.screenings;
  const { task } = match;
  const checking = isChecking(task);
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        {current ? (
          <p className="text-xs leading-5 text-ink-500">
            Checked <LocalTime value={current.createdAt} />
          </p>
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
          {match.override === "include" ? "Put on the Accept tab" : "Kept off the Accept tab"}
          {match.overrideByName ? ` by ${match.overrideByName}` : ""}
          {match.overrideAt ? (
            <>
              , <LocalTime value={match.overrideAt} />
            </>
          ) : null}
          .
        </MatchNotice>
      ) : null}
      {task && !checking ? <MatchNotice tone="warning">Please check. {task.error}</MatchNotice> : null}
      {current?.needsReview ? <MatchNotice tone="warning">Please check. {current.reviewReasons.join(" ")}</MatchNotice> : null}
      {match.disagrees && !checking ? <MatchNotice tone="warning">{CHECKS_DISAGREE}</MatchNotice> : null}
      {match.betterJob ? <BetterJobNotice applicationId={applicationId} name={name} job={match.betterJob} canSuggest={canDecide} /> : null}
      {match.outdated && !checking ? <MatchNotice tone="info">The job’s scoring changed after this check. Recheck the CV under More to score it the new way.</MatchNotice> : null}
      {current && !current.scored ? <MatchNotice tone="info">Old scoring. This result is from before the job had a scoring setup.</MatchNotice> : null}

      {current?.scored ? (
        <ScorePanel applicationId={applicationId} scored={current.scored} toConfirm={current.needsReview} canEdit={canEdit} />
      ) : current ? (
        <CvResult screening={current} weights={match.weights} />
      ) : null}
      {match.screenings.length ? <MatchHistory screenings={match.screenings} /> : null}
    </div>
  );
}
