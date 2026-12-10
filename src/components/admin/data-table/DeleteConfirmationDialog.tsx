"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { DeleteConfirmationDialogProps } from "@/types/admin";

/** Asks before a destructive action. The confirm button stays disabled while the action runs; a failure is shown in place. */
export function DeleteConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Delete",
  pending = false,
  error,
}: DeleteConfirmationDialogProps) {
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
          <Button variant="danger" onClick={onConfirm} disabled={pending} aria-busy={pending}>
            {pending ? "Working…" : confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-danger-50 text-danger-600 ring-1 ring-danger-100 ring-inset" aria-hidden="true">
          <TriangleAlert className="size-5" strokeWidth={1.75} />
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
