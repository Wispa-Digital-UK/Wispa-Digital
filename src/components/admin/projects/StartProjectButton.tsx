"use client";

import { FolderPlus } from "lucide-react";
import { useId, useState } from "react";
import { startClientProjectAction, startLeadProjectAction } from "@/app/admin/(shell)/projects/actions";
import { TableActionButton } from "@/components/admin/data-table/TableActionButton";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Switch } from "@/components/ui/Switch";
import { useRowAction } from "@/hooks/useRowAction";
import type { StartProjectButtonProps } from "@/types/admin";

/**
 * Starts a project for a client, or for a lead (which becomes a client first), after a short dialog that says what
 * happens and asks whether the client sees it: "Show in the client portal" is on unless switched off. Not a warning,
 * so it isn't styled as one. The new project opens when it's made.
 */
export function StartProjectButton({ source, name, variant = "primary", size = "md", compact = false }: StartProjectButtonProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(true);
  const { run, pending, error, clearError } = useRowAction(
    () => (source.kind === "lead" ? startLeadProjectAction(source.id, visible) : startClientProjectAction(source.id, visible)),
    { onSuccess: () => setOpen(false) },
  );
  const becomes =
    source.kind === "client"
      ? null
      : source.becomesClient === false
        ? "The lead is marked as won."
        : source.becomesClient
          ? `${name} becomes a client and the lead is marked as won.`
          : "Their lead becomes a client if it isn’t one already, and is marked as won.";
  const close = () => {
    setOpen(false);
    clearError();
  };

  return (
    <>
      {compact ? (
        <TableActionButton label={`Start a project for ${name}`} tooltip="Start project" onClick={() => setOpen(true)} disabled={pending} opensDialog>
          <FolderPlus aria-hidden="true" />
        </TableActionButton>
      ) : (
        <Button variant={variant} size={size} onClick={() => setOpen(true)} disabled={pending} aria-haspopup="dialog">
          <FolderPlus aria-hidden="true" /> Start project
        </Button>
      )}
      {open ? (
        <Modal
          open={open}
          onClose={close}
          title={`Start a project for ${name}?`}
          size="sm"
          icon={<FolderPlus className="size-5" strokeWidth={1.75} />}
          footer={
            <>
              <Button variant="secondary" onClick={close} disabled={pending}>
                Cancel
              </Button>
              <Button variant="primary" onClick={run} disabled={pending} aria-busy={pending}>
                {pending ? "Starting…" : "Start project"}
              </Button>
            </>
          }
        >
          <div className="space-y-4 text-sm leading-6 text-ink-700">
            <p>{becomes ? `${becomes} ` : ""}A new project opens in planning, and you go straight to it.</p>
            <label htmlFor={`${id}-visible`} className="flex cursor-pointer items-start justify-between gap-4 rounded-xl bg-ink-50 p-4 ring-1 ring-line ring-inset">
              <span className="min-w-0">
                <span className="block font-medium text-ink-950">Show in the client portal</span>
                <span id={`${id}-hint`} className="mt-0.5 block text-[13px] leading-5 text-ink-500">
                  {visible
                    ? "The client sees it straight away, with its meetings, messages and shared files."
                    : "Only the team sees it until you press Show to client on the project."}
                </span>
              </span>
              <Switch id={`${id}-visible`} checked={visible} onChange={(event) => setVisible(event.target.checked)} aria-describedby={`${id}-hint`} className="mt-0.5" />
            </label>
            {error ? (
              <p className="rounded-lg bg-danger-50 px-3 py-2 text-[13px] leading-5 text-danger-700 ring-1 ring-danger-100 ring-inset" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        </Modal>
      ) : null}
    </>
  );
}
