"use client";

import { ArrowRight, BookmarkCheck, Hourglass } from "lucide-react";
import Link from "next/link";
import { MatchScore } from "@/components/admin/screening/MatchScore";
import { RejectButton } from "@/components/admin/hiring/RejectButton";
import { Button } from "@/components/ui/Button";
import { MOVE_RULE, nextSteps } from "@/config/scoring";
import { useApplicantStage } from "@/hooks/useApplicantStage";
import { isChecking, scoreText, suggestionText } from "@/lib/cv-match";
import { plural } from "@/lib/text";
import { buttonClasses } from "@/lib/ui-classes";
import type { DecisionBoxProps } from "@/types/scoring";

/**
 * What the score suggests and the three decisions, always in the same place: nothing above or beside the buttons
 * changes size with the stage. A person decides: pressing against the suggestion is fine, it only asks why.
 */
export function DecisionBox({ application, match, canEdit, canDecide, nextHref }: DecisionBoxProps) {
  const { status, suggestion, next, pending, move } = useApplicantStage();
  const { score, oldScoring } = application;
  const scored = match?.screenings[0]?.scored ?? null;
  const unclear = scored?.result.unclear.length ?? 0;
  const open = status === "new" || status === "waitlist";
  const unread = scored !== null && !scored.result.readable;

  const title = suggestion
    ? `${suggestionText(suggestion)}${score === null || unread ? "" : ` (${scoreText(score, scored?.high)})`}`
    : score !== null
      ? `Old scoring: ${score}%`
      : isChecking(match?.task ?? null)
        ? "Checking the CV"
        : "No suggestion";
  const note = unread
    ? "The CV could not be read. Ask for a new one."
    : suggestion
      ? unclear && suggestion !== "check"
        ? `Not final: ${plural(unclear, "fact")} to check.`
        : null
      : oldScoring
        ? "Approve this job’s scoring setup to get a suggestion."
        : "Read the CV and decide.";

  return (
    <section aria-label="Decision" className="grid gap-4 rounded-2xl bg-ink-950/[0.03] p-4 ring-1 ring-ink-950/[0.06] ring-inset sm:p-5">
      <div className="flex items-center gap-4">
        <MatchScore score={unread ? null : score} suggestion={suggestion} old={oldScoring} size="lg" />
        <div className="min-w-0">
          <p className="font-display text-base font-semibold text-ink-950">{title}</p>
          {note ? <p className="mt-0.5 text-[13px] leading-5 text-ink-600">{note}</p> : null}
        </div>
      </div>
      {canEdit ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant={open && suggestion === "accept" ? "primary" : "secondary"} disabled={!next.includes("shortlisted") || pending} onClick={() => move("shortlisted")} className="min-w-32">
            <BookmarkCheck aria-hidden="true" /> {status === "shortlisted" ? "Shortlisted" : "Shortlist"}
          </Button>
          <Button size="sm" variant={status === "new" && suggestion === "waitlist" ? "primary" : "secondary"} disabled={!next.includes("waitlist") || pending} onClick={() => move("waitlist")} className="min-w-36">
            <Hourglass aria-hidden="true" /> {status === "waitlist" ? "On the waitlist" : "Waitlist"}
          </Button>
          {canDecide ? <RejectButton /> : null}
          {match?.next && nextHref ? (
            <Link href={nextHref} scroll={false} className={buttonClasses("ghost", "sm", "sm:ml-auto")} title={match.next.name}>
              Next candidate <ArrowRight aria-hidden="true" />
            </Link>
          ) : null}
          <p className="min-h-15 basis-full text-[13px] leading-5 text-ink-600 sm:min-h-10">{open && suggestion && !unread ? nextSteps[suggestion] : MOVE_RULE}</p>
        </div>
      ) : null}
    </section>
  );
}
