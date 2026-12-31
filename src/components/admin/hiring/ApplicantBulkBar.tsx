"use client";

import { Archive, ArchiveRestore, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { archiveApplicantsAction, bulkSetStatusAction, restoreApplicantsAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { CompareButton } from "@/components/admin/hiring/CompareButton";
import { ReasonDialog } from "@/components/admin/hiring/ReasonDialog";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Select } from "@/components/ui/Select";
import { atsStages } from "@/config/ats";
import { useBulkMove } from "@/hooks/useBulkMove";
import { useBulkSelection } from "@/hooks/useBulkSelection";
import { useToast } from "@/hooks/useToast";
import { nextStages } from "@/lib/decisions";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { ApplicantBulkBarProps } from "@/types/hiring";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/models/inbox";

/**
 * Acts on the applicants ticked in the table: move them all to one stage, compare them, or archive them. Selecting needs
 * the decide permission, like doing it one by one. Rejecting is done one person at a time, each with a reason.
 */
export function ApplicantBulkBar({ people, canDecide, archived }: ApplicantBulkBarProps) {
  const router = useRouter();
  const toast = useToast();
  const { ids, total, setAll } = useBulkSelection("applicants");
  const [stage, setStage] = useState<ApplicationStatus | "">("");
  const { ask, dialog } = useBulkMove({
    people,
    action: bulkSetStatusAction,
    onDone: () => {
      setStage("");
      setAll(false);
    },
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (work: () => Promise<{ ok: boolean; message?: string }>) =>
    startTransition(async () => {
      const result = await work();
      if (!result.ok) {
        startTransition(() => setError(result.message ?? "That didn’t work. Try again."));
        toast(result.message ?? "That didn’t work.", "error");
        return;
      }
      setError(null);
      setAll(false);
      if (result.message) toast(result.message, "success");
      router.refresh();
    });

  // Only stages that everyone ticked can go to next.
  const ticked = people.filter((person) => ids.includes(person.id));
  const options = APPLICATION_STATUSES.filter(
    (status) => status !== "rejected" && (canDecide || (status !== "selected" && status !== "talent_pool")) && ticked.every((person) => nextStages({ status: person.status, hired: false }).includes(status)),
  );
  if (total === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-soft ring-1 ring-line" role="region" aria-label="Bulk actions">
      <label className="inline-flex items-center gap-2 text-sm text-ink-700">
        <Checkbox checked={ids.length > 0 && ids.length === total} onChange={(event) => setAll(event.target.checked)} />
        {ids.length ? `${plural(ids.length, "applicant")} selected` : "Select all on this page"}
      </label>
      {ids.length ? (
        <>
          <div className={cn("flex items-center gap-2", archived === "only" && "hidden")}>
            <label htmlFor="bulk-stage" className="sr-only">
              Move to stage
            </label>
            <Select id="bulk-stage" value={stage && options.includes(stage) ? stage : ""} disabled={!options.length} onChange={(event) => setStage(event.target.value as ApplicationStatus | "")} className="h-9 w-44">
              <option value="">{options.length ? "Move to…" : "No shared next stage"}</option>
              {options.map((status) => (
                <option key={status} value={status}>
                  {atsStages[status].label}
                </option>
              ))}
            </Select>
            <Button size="sm" variant="secondary" disabled={!stage || !options.includes(stage) || pending} onClick={() => stage && ask(ids, stage)}>
              Move
            </Button>
          </div>
          <CompareButton people={ticked} />
          {canDecide && archived !== "only" ? (
            <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => archiveApplicantsAction(ids))}>
              <Archive aria-hidden="true" /> Archive
            </Button>
          ) : null}
          {canDecide && archived ? (
            <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => restoreApplicantsAction(ids))}>
              <ArchiveRestore aria-hidden="true" /> Restore
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" onClick={() => setAll(false)} className="ml-auto">
            <X aria-hidden="true" /> Clear
          </Button>
        </>
      ) : null}
      {error ? (
        <p className="w-full text-xs text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
      <ReasonDialog {...dialog} />
    </div>
  );
}
