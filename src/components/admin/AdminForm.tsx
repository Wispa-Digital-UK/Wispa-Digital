"use client";

import { CheckCircle2, AlertCircle } from "lucide-react";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { ActionState, FieldErrors, FormAction } from "@/types/actions";

interface FormContextValue {
  errors: FieldErrors;
  pending: boolean;
}

const FormContext = createContext<FormContextValue>({ errors: {}, pending: false });

/** First server-side error for a field (dotted path), if any. */
export function useFieldError(name: string): string | undefined {
  return useContext(FormContext).errors[name]?.[0];
}

/** All errors whose path starts with `prefix.`, for nested editors. */
export function useFieldErrors(prefix: string): FieldErrors {
  const { errors } = useContext(FormContext);
  return Object.fromEntries(Object.entries(errors).filter(([key]) => key === prefix || key.startsWith(`${prefix}.`)));
}

export function useFormPending(): boolean {
  return useContext(FormContext).pending;
}

interface AdminFormProps<T> {
  action: FormAction<T>;
  children: ReactNode;
  submitLabel?: string;
  /** Extra buttons next to Save (e.g. "View on site"). */
  secondary?: ReactNode;
  resetOnSuccess?: boolean;
  /** "bar": sticky save bar for long editors. "inline": compact, for dialogs and small forms. */
  layout?: "bar" | "inline";
  className?: string;
}

/**
 * Admin form shell. Submits via onSubmit (not the `action` prop) so React
 * doesn't reset uncontrolled fields after a failed validation.
 */
export function AdminForm<T>({
  action,
  children,
  submitLabel = "Save changes",
  secondary,
  resetOnSuccess = false,
  layout = "bar",
  className,
}: AdminFormProps<T>) {
  const [state, dispatch, pending] = useActionState<ActionState<T>, FormData>(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && resetOnSuccess) formRef.current?.reset();
    if (state && !state.ok && state.fieldErrors) {
      // Move focus to the first invalid control so keyboard users land on it.
      formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
    }
  }, [state, resetOnSuccess]);

  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  return (
    <FormContext value={{ errors, pending }}>
      <form
        ref={formRef}
        noValidate
        className={className}
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          startTransition(() => dispatch(formData));
        }}
      >
        {children}
        <div
          className={cn(
            "flex flex-wrap items-center justify-end gap-3",
            layout === "bar"
              ? "sticky bottom-0 z-10 -mx-4 mt-6 border-t border-ink-200 bg-paper/90 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8"
              : "mt-5",
          )}
        >
          <FormStatus state={state} />
          {secondary}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
        </div>
      </form>
    </FormContext>
  );
}

function FormStatus<T>({ state }: { state: ActionState<T> }) {
  return (
    <p aria-live="polite" className="mr-auto min-h-5 text-[13px]">
      {state?.ok ? (
        <span className="inline-flex items-center gap-1.5 text-success-600">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {state.message ?? "Saved."}
        </span>
      ) : state ? (
        <span className="inline-flex items-center gap-1.5 text-danger-600">
          <AlertCircle className="size-4" aria-hidden="true" />
          {state.message}
        </span>
      ) : null}
    </p>
  );
}
