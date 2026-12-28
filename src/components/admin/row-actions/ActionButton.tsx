"use client";

import { useState } from "react";
import { DeleteConfirmationDialog } from "@/components/admin/data-table/DeleteConfirmationDialog";
import { Button } from "@/components/ui/Button";
import { useRowAction } from "@/hooks/useRowAction";
import type { RowActionButtonProps } from "@/types/admin";

/** Runs a bound Server Action from a button, with optional confirmation dialog. */
export function ActionButton({ action, children, variant = "secondary", size = "sm", confirm, redirectTo, ariaLabel, className }: RowActionButtonProps) {
  const [open, setOpen] = useState(false);
  // The confirmation dialog is created the first time it opens (then kept), not up front with every button.
  const [mounted, setMounted] = useState(false);
  const { run, pending, error, clearError } = useRowAction(action, { redirectTo, onSuccess: () => setOpen(false) });

  return (
    <>
      <Button
        variant={variant}
        size={size}
        disabled={pending}
        aria-label={ariaLabel}
        className={className}
        onClick={() => {
          if (confirm) {
            setMounted(true);
            setOpen(true);
          } else {
            run();
          }
        }}
      >
        {children}
      </Button>
      {error && !confirm ? (
        <span className="text-xs text-danger-600" role="alert">
          {error}
        </span>
      ) : null}
      {confirm && mounted ? (
        <DeleteConfirmationDialog
          open={open}
          onClose={() => {
            setOpen(false);
            clearError();
          }}
          onConfirm={run}
          title={confirm.title}
          body={confirm.body}
          confirmLabel={confirm.confirmLabel}
          tone={confirm.tone}
          pending={pending}
          error={error}
        />
      ) : null}
    </>
  );
}
