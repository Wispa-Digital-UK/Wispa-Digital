"use client";

import { startTransition, useActionState, useEffect, useEffectEvent, useRef } from "react";
import { AdminFormStatus } from "@/components/admin/AdminFormStatus";
import { AdminFormContext } from "@/components/admin/admin-form-context";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { ActionResult, ActionState } from "@/types/actions";
import type { AdminFormProps } from "@/types/admin";

/**
 * Admin form shell. Submits via onSubmit (not the `action` prop) so React
 * doesn't reset uncontrolled fields after a failed validation.
 */
export function AdminForm<T>({
  action,
  children,
  submitLabel = "Save changes",
  submitIntent,
  submitVariant,
  secondary,
  resetOnSuccess = false,
  layout = "bar",
  className,
  onSuccess,
}: AdminFormProps<T>) {
  const [state, dispatch, pending] = useActionState<ActionState<T>, FormData>(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const succeeded = useEffectEvent((result: ActionResult<T>) => onSuccess?.(result));

  useEffect(() => {
    if (state?.ok) succeeded(state);
    if (state?.ok && resetOnSuccess) formRef.current?.reset();
    if (state && !state.ok && state.fieldErrors) {
      // Move focus to the first invalid control so keyboard users land on it.
      formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
    }
  }, [state, resetOnSuccess]);

  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  return (
    <AdminFormContext value={{ errors, pending }}>
      <form
        ref={formRef}
        noValidate
        className={className}
        onSubmit={(event) => {
          event.preventDefault();
          // A field still working (e.g. a file uploading) marks itself aria-busy: wait for it rather than save without it.
          if (event.currentTarget.querySelector("[aria-busy='true']")) return;
          // The pressed button rides along, so a form with "Save draft" and "Publish" knows which one it was.
          const formData = new FormData(event.currentTarget, event.nativeEvent.submitter);
          startTransition(() => dispatch(formData));
        }}
      >
        {children}
        <div
          className={cn(
            "flex flex-wrap items-center justify-end gap-3",
            layout === "bar"
              ? "sticky bottom-4 z-10 mt-8 rounded-card border border-line bg-card/90 py-2.5 pr-2.5 pl-4 shadow-lift backdrop-blur-md sm:bottom-6"
              : "mt-5",
          )}
        >
          <AdminFormStatus state={state} />
          {secondary}
          <Button type="submit" variant={submitVariant} name={submitIntent ? "intent" : undefined} value={submitIntent} disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
        </div>
      </form>
    </AdminFormContext>
  );
}
