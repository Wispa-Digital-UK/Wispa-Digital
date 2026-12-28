import { FileText, Loader2, TriangleAlert, UserRound } from "lucide-react";
import Link from "next/link";
import { ApplicantStageProvider } from "@/components/admin/ats/ApplicantStageProvider";
import { StageLabel } from "@/components/admin/ats/StageLabel";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { MatchScore } from "@/components/admin/screening/MatchScore";
import { ShortlistBox } from "@/components/admin/screening/ShortlistBox";
import { ShortlistButton } from "@/components/admin/screening/ShortlistButton";
import { SkillChips } from "@/components/admin/screening/SkillChips";
import { Badge } from "@/components/ui/Badge";
import { isChecking, scoreBand, uncheckedLabel } from "@/lib/cv-match";
import { formatShortDate } from "@/lib/dates";
import { buttonClasses } from "@/lib/ui-classes";
import type { FilteredCandidateCardProps } from "@/types/screening";

/** One screened candidate: their match, what the CV shows and doesn't, and the way to shortlist them. */
export function FilteredCandidateCard({ candidate, openHref, canEdit, canSchedule }: FilteredCandidateCardProps) {
  const { task, score } = candidate;
  const checking = isChecking(task);
  const review = task && !checking ? (task.error ?? "Read this CV by hand.") : candidate.reviewReasons.join(" ");
  const band = score === null ? null : scoreBand(score);
  const unchecked = uncheckedLabel(candidate);
  return (
    <ApplicantStageProvider applicationId={candidate.id} name={candidate.name} status={candidate.status} changedAt={candidate.statusChangedAt} canSchedule={canSchedule} stay>
      <li className="flex gap-4 px-5 py-5 max-sm:flex-wrap">
        {canEdit ? (
          <span className="pt-4">
            <ShortlistBox applicationId={candidate.id} name={candidate.name} />
          </span>
        ) : null}
        {unchecked ? <p className="w-14 shrink-0 text-center text-[11px] leading-4 text-ink-500">{unchecked}</p> : <MatchScore score={score} />}
        <div className="grid min-w-0 flex-1 basis-64 content-start gap-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <Link href={openHref} scroll={false} className="font-display text-base font-semibold text-ink-950 hover:text-accent-700">
              {candidate.name}
            </Link>
            {band ? <Badge tone={band.tone}>{band.label}</Badge> : null}
            <StageLabel />
            {candidate.override && !unchecked ? <Badge tone="accent">{candidate.override === "include" ? "Added by HR" : "Kept out by HR"}</Badge> : null}
          </div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-500">
            <span>{candidate.jobTitle}</span>
            {candidate.departmentName ? <DepartmentChip name={candidate.departmentName} color={candidate.departmentColor ?? "slate"} /> : null}
            <span>· Applied {formatShortDate(candidate.createdAt)}</span>
            {candidate.experienceYears !== null ? <span>· {candidate.experienceYears === 1 ? "1 year’s" : `${candidate.experienceYears} years’`} experience</span> : null}
          </p>
          {candidate.matchSummary ? <p className="line-clamp-2 max-w-3xl text-sm leading-6 text-ink-700">{candidate.matchSummary}</p> : null}
          <SkillChips label="Matching" items={candidate.matchedSkills} tone="matched" limit={6} />
          <SkillChips label="Missing must-haves" items={candidate.missing} tone="missing" limit={4} />
          {task && checking ? (
            <p className="flex items-center gap-1.5 text-[13px] text-ink-500">
              <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden="true" /> {task.status === "queued" ? "Waiting to be checked" : "Being checked now"}
            </p>
          ) : review && candidate.override === null ? (
            <p className="flex items-start gap-1.5 text-[13px] leading-5 text-warning-700">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> {review}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-start gap-2 sm:flex-col sm:items-end">
          {canEdit ? <ShortlistButton /> : null}
          <Link href={openHref} scroll={false} className={buttonClasses("secondary", "sm")}>
            {score === null ? (
              <>
                <UserRound aria-hidden="true" /> View applicant
              </>
            ) : (
              <>
                <FileText aria-hidden="true" /> Why this score?
              </>
            )}
          </Link>
        </div>
      </li>
    </ApplicantStageProvider>
  );
}
