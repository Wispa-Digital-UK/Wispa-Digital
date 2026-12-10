"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { RowActionButtonProps } from "@/types/admin";

/** Runs a bound Server Action from a button, with optional confirmation dialog. */
export function ActionButton({ action, children, variant = "secondary", size = "sm", confirm, redirectTo, ariaLabel, className }: RowActionButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = () =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setError(null);
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    });

  return (
    <>
      <Button
        variant={variant}
        size={size}
        disabled={pending}
        aria-label={ariaLabel}
        className={className}
        onClick={() => (confirm ? setOpen(true) : run())}
      >
        {children}
      </Button>
      {error && !confirm ? (
        <span className="text-xs text-danger-600" role="alert">
          {error}
        </span>
      ) : null}
      {confirm ? (
        <Modal
          open={open}
          onClose={() => {
            setOpen(false);
            setError(null);
          }}
          title={confirm.title}
          size="sm"
          footer={
            <>
              <Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
                Cancel
              </Button>
              <Button variant="danger" onClick={run} disabled={pending}>
                {pending ? "Working…" : (confirm.confirmLabel ?? "Delete")}
              </Button>
            </>
          }
        >
          <div className="text-sm text-ink-700">{confirm.body}</div>
          {error ? (
            <p className="mt-3 text-sm text-danger-600" role="alert">
              {error}
            </p>
          ) : null}
        </Modal>
      ) : null}
    </>
  );
}
