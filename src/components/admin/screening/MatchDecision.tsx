"use client";

import { Ban, ListPlus, MoreHorizontal, RefreshCw, RotateCcw, UserRoundSearch } from "lucide-react";
import { useState } from "react";
import { recheckCvAction, setAllowedAction, setOverrideAction } from "@/app/admin/(shell)/hiring/filtered/actions";
import { DeleteConfirmationDialog } from "@/components/admin/data-table/DeleteConfirmationDialog";
import { JobMenuButton } from "@/components/admin/hiring/JobMenuButton";
import { MoreMenu } from "@/components/admin/MoreMenu";
import { useRowAction } from "@/hooks/useRowAction";
import { isChecking } from "@/lib/cv-match";
import { buttonClasses, menuItemClass } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { MatchDecisionProps } from "@/types/screening";

/** What can be done about the check itself: run it again, overrule who it recommends, or do without it. */
export function MatchDecision({ applicationId, match }: MatchDecisionProps) {
  const [asking, setAsking] = useState(false);
  const byHand = useRowAction(setAllowedAction.bind(null, applicationId, false), { onSuccess: () => setAsking(false) });
  const canRecheck = match.enabled && match.allowed && !isChecking(match.task) && (match.screenings.length > 0 || match.task !== null);
  const canStop = match.jobId !== null && match.allowed;
  const override = (value: "include" | "exclude" | null) => setOverrideAction.bind(null, applicationId, value);

  return (
    <div>
      <MoreMenu
        label="More for this CV"
        buttonClassName={buttonClasses("secondary", "sm")}
        button={
          <>
            <MoreHorizontal aria-hidden="true" /> More
          </>
        }
      >
        <li role="none">
          <JobMenuButton action={recheckCvAction.bind(null, applicationId)} label="Recheck CV" icon={RefreshCw} disabled={!canRecheck} />
        </li>
        <li role="none">
          <JobMenuButton action={override("include")} label="Add to Recommended" icon={ListPlus} disabled={match.override === "include"} />
        </li>
        <li role="none">
          <JobMenuButton action={override("exclude")} label="Keep out of Recommended" icon={Ban} disabled={match.override === "exclude"} />
        </li>
        <li role="none">
          <JobMenuButton action={override(null)} label="Let the score decide" icon={RotateCcw} disabled={match.override === null} />
        </li>
        <li role="none">
          <button type="button" role="menuitem" disabled={!canStop} onClick={() => setAsking(true)} className={cn(menuItemClass, "disabled:pointer-events-none disabled:opacity-45")}>
            <UserRoundSearch strokeWidth={1.75} aria-hidden="true" /> Review by hand only…
          </button>
        </li>
      </MoreMenu>
      <DeleteConfirmationDialog
        open={asking}
        onClose={() => {
          setAsking(false);
          byHand.clearError();
        }}
        onConfirm={byHand.run}
        title="Review this person without the automatic check?"
        body="Their CV leaves the queue and its results are deleted. Use this when they ask for it."
        confirmLabel="Stop and delete"
        pending={byHand.pending}
        error={byHand.error}
      />
    </div>
  );
}
