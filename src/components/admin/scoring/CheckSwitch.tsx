"use client";

import { setCheckAction } from "@/app/admin/(shell)/hiring/jobs/[id]/scoring/actions";
import { Button } from "@/components/ui/Button";
import { useRowAction } from "@/hooks/useRowAction";
import type { CheckSwitchProps } from "@/types/scoring";

/** Whether new CVs are checked by themselves. */
export function CheckSwitch({ jobId, checking }: CheckSwitchProps) {
  const { run, pending } = useRowAction(setCheckAction.bind(null, jobId, !checking));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-700">{checking ? "New CVs are checked as they come in." : "The automatic check is switched off for this job."}</p>
      <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={run}>
        {checking ? "Switch off" : "Switch on"}
      </Button>
    </div>
  );
}
