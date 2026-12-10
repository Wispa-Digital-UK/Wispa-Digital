"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { DeleteConfirmationDialog } from "@/components/admin/data-table/DeleteConfirmationDialog";
import { TableActionButton } from "@/components/admin/data-table/TableActionButton";
import { useRowAction } from "@/hooks/useRowAction";
import type { DeleteActionProps } from "@/types/admin";

/** Trash button that asks for confirmation, then runs the record's existing delete action. */
export function DeleteAction({ action, label, title, body, confirmLabel = "Delete", redirectTo }: DeleteActionProps) {
  const [open, setOpen] = useState(false);
  // The dialog is created the first time it opens (then kept), not up front for every row of the table.
  const [mounted, setMounted] = useState(false);
  const { run, pending, error, clearError } = useRowAction(action, { redirectTo, onSuccess: () => setOpen(false) });

  return (
    <>
      <TableActionButton
        label={`${confirmLabel} ${label}`}
        tooltip={confirmLabel}
        tone="danger"
        opensDialog
        disabled={pending}
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        <Trash2 aria-hidden="true" />
      </TableActionButton>
      {mounted ? (
        <DeleteConfirmationDialog
          open={open}
          onClose={() => {
            setOpen(false);
            clearError();
          }}
          onConfirm={run}
          title={title}
          body={body}
          confirmLabel={confirmLabel}
          pending={pending}
          error={error}
        />
      ) : null}
    </>
  );
}
