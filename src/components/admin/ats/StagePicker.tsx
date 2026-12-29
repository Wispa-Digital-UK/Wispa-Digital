"use client";

import { StagePills } from "@/components/admin/ats/StagePills";
import { MoreOptions } from "@/components/admin/MoreOptions";
import { MOVE_RULE } from "@/config/scoring";
import { useApplicantStage } from "@/hooks/useApplicantStage";
import type { StagePickerProps } from "@/types/admin";

/** The applicant's stage and where they can go from it. Putting a mistake right is folded away, as it needs a reason. */
export function StagePicker({ applicationId }: StagePickerProps) {
  const { status, next, back, pending, error } = useApplicantStage();
  return (
    <fieldset disabled={pending}>
      <legend className="mb-2 text-xs font-medium text-ink-500">Stage</legend>
      <StagePills name={`stage-${applicationId}`} stages={[status, ...next]} />
      {back.length ? (
        <div className="mt-3">
          <MoreOptions key={status} label="Move back" hint="to fix a mistake" className="mt-2.5">
            <StagePills name={`back-${applicationId}`} stages={back} />
          </MoreOptions>
        </div>
      ) : null}
      <p className="mt-2.5 text-xs leading-5 text-ink-500">{next.length || back.length ? MOVE_RULE : "They are hired, so their stage can’t change."}</p>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger-600">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
