"use client";

import { Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { bulkDeleteAction, bulkSetStatusAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { DeleteConfirmationDialog } from "@/components/admin/data-table/DeleteConfirmationDialog";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Select } from "@/components/ui/Select";
import { atsStages } from "@/config/ats";
import { useToast } from "@/hooks/useToast";
import { plural } from "@/lib/text";
import type { ApplicantBulkBarProps } from "@/types/hiring";
import { APPLICATION_STATUSES } from "@/types/models/inbox";

const GROUP = "applicants";

const boxes = () => [...document.querySelectorAll<HTMLInputElement>(`input[data-bulk="${GROUP}"]`)];

/**
 * Acts on the applicants ticked in the table: move them all to one stage, or delete them. Selecting or rejecting
 * several at once needs the decide permission, like doing it one by one; rejections send no email.
 */
export function ApplicantBulkBar({ canDecide, canDelete }: ApplicantBulkBarProps) {
  const router = useRouter();
  const toast = useToast();
  const [ids, setIds] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [stage, setStage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const read = () => {
      const all = boxes();
      setTotal(all.length);
      setIds(all.filter((box) => box.checked).map((box) => box.value));
    };
    read();
    const onChange = (event: Event) => {
      if (event.target instanceof HTMLInputElement && event.target.dataset.bulk === GROUP) read();
    };
    document.addEventListener("change", onChange);
    return () => document.removeEventListener("change", onChange);
  }, []);

  const setAll = (checked: boolean) => {
    for (const box of boxes()) box.checked = checked;
    setIds(checked ? boxes().map((box) => box.value) : []);
  };

  const run = (work: () => Promise<{ ok: boolean; message?: string }>) =>
    startTransition(async () => {
      const result = await work();
      if (!result.ok) {
        startTransition(() => setError(result.message ?? "That didn’t work. Try again."));
        toast(result.message ?? "That didn’t work.", "error");
        return;
      }
      setError(null);
      setConfirming(false);
      setStage("");
      setAll(false);
      if (result.message) toast(result.message, "success");
      router.refresh();
    });

  const options = APPLICATION_STATUSES.filter((status) => canDecide || (status !== "selected" && status !== "rejected"));
  if (total === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-soft ring-1 ring-line" role="region" aria-label="Bulk actions">
      <label className="inline-flex items-center gap-2 text-sm text-ink-700">
        <Checkbox checked={ids.length > 0 && ids.length === total} onChange={(event) => setAll(event.target.checked)} />
        {ids.length ? `${plural(ids.length, "applicant")} selected` : "Select all on this page"}
      </label>
      {ids.length ? (
        <>
          <div className="flex items-center gap-2">
            <label htmlFor="bulk-stage" className="sr-only">
              Move to stage
            </label>
            <Select id="bulk-stage" value={stage} onChange={(event) => setStage(event.target.value)} className="h-9 w-44">
              <option value="">Move to…</option>
              {options.map((status) => (
                <option key={status} value={status}>
                  {atsStages[status].label}
                </option>
              ))}
            </Select>
            <Button size="sm" variant="secondary" disabled={!stage || pending} onClick={() => run(() => bulkSetStatusAction(ids, stage))}>
              Move
            </Button>
          </div>
          {canDelete ? (
            <Button size="sm" variant="ghost" className="text-danger-600 hover:bg-danger-50" disabled={pending} onClick={() => setConfirming(true)}>
              <Trash2 aria-hidden="true" /> Delete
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
      <DeleteConfirmationDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => run(() => bulkDeleteAction(ids))}
        title={`Delete ${plural(ids.length, "application")}?`}
        body="The applications, their notes and CVs will be permanently deleted."
        pending={pending}
        error={error}
      />
    </div>
  );
}
