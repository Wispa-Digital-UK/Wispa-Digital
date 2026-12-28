"use client";

import { CircleHelp, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import type { DeleteConfirmationDialogProps } from "@/types/admin";

/** Asks before an action: in red when something is lost, in the usual colours when `tone` is primary. The confirm button stays disabled while the action runs; a failure is shown in place. */
export function DeleteConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Delete",
  tone = "danger",
  pending = false,
  error,
}: DeleteConfirmationDialogProps) {
  const Icon = tone === "danger" ? TriangleAlert : CircleHelp;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button variant={tone} onClick={onConfirm} disabled={pending} aria-busy={pending}>
            {pending ? "Working…" : confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full ring-1 ring-inset",
            tone === "danger" ? "bg-danger-50 text-danger-600 ring-danger-100" : "bg-accent-50 text-accent-700 ring-accent-200",
          )}
          aria-hidden="true"
        >
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 pt-0.5 text-sm leading-6 text-ink-700">
          {body}
          {error ? (
            <p className="mt-3 rounded-lg bg-danger-50 px-3 py-2 text-[13px] leading-5 text-danger-700 ring-1 ring-danger-100 ring-inset" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
