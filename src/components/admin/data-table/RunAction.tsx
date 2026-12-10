"use client";

import { TableActionButton } from "@/components/admin/data-table/TableActionButton";
import { useRowAction } from "@/hooks/useRowAction";
import type { RunActionProps } from "@/types/admin";

/** Icon button that runs a safe, reversible action at once (e.g. mark as handled). A failure shows in its tooltip. */
export function RunAction({ action, label, tooltip, children }: RunActionProps) {
  const { run, pending, error } = useRowAction(action);

  return (
    <>
      <TableActionButton label={label} tooltip={error ?? tooltip} tooltipOpen={Boolean(error)} disabled={pending} onClick={run}>
        {children}
      </TableActionButton>
      {error ? (
        <span className="sr-only" role="alert">
          {error}
        </span>
      ) : null}
    </>
  );
}
