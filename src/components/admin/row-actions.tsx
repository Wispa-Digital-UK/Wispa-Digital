"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import type { ActionResult } from "@/types/actions";

/** Optimistic on/off switch for published / open / featured flags. */
export function FlagToggle({
  checked,
  action,
  label,
}: {
  checked: boolean;
  action: (value: boolean) => Promise<ActionResult>;
  /** Accessible name, e.g. "Published: Web development". */
  label: string;
}) {
  const router = useRouter();
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex items-center gap-2">
      <Switch
        checked={optimistic}
        aria-label={label}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.checked;
          startTransition(async () => {
            setOptimistic(next);
            const result = await action(next);
            setError(result.ok ? null : result.message);
            router.refresh();
          });
        }}
      />
      {error ? (
        <span className="text-xs text-danger-600" role="alert">
          {error}
        </span>
      ) : null}
    </span>
  );
}

/** Up/down buttons for manual ordering. */
export function MoveButtons({
  action,
  isFirst,
  isLast,
  label,
}: {
  action: (direction: "up" | "down") => Promise<ActionResult>;
  isFirst: boolean;
  isLast: boolean;
  label: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (direction: "up" | "down") =>
    startTransition(async () => {
      await action(direction);
      router.refresh();
    });
  const buttonClass =
    "grid size-7 place-items-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-900 disabled:pointer-events-none disabled:opacity-25";
  return (
    <span className="inline-flex">
      <button type="button" className={buttonClass} disabled={pending || isFirst} onClick={() => run("up")} aria-label={`Move ${label} up`}>
        <ArrowUp className="size-4" aria-hidden="true" />
      </button>
      <button type="button" className={buttonClass} disabled={pending || isLast} onClick={() => run("down")} aria-label={`Move ${label} down`}>
        <ArrowDown className="size-4" aria-hidden="true" />
      </button>
    </span>
  );
}

interface ActionButtonProps {
  action: () => Promise<ActionResult>;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ask before running (for destructive actions). */
  confirm?: { title: string; body: ReactNode; confirmLabel?: string };
  /** Navigate here after success (e.g. back to the list after delete). */
  redirectTo?: string;
  ariaLabel?: string;
  className?: string;
}

/** Runs a bound Server Action from a button, with optional confirmation dialog. */
export function ActionButton({ action, children, variant = "secondary", size = "sm", confirm, redirectTo, ariaLabel, className }: ActionButtonProps) {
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
