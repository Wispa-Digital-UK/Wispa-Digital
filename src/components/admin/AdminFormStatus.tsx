import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { AdminFormStatusProps } from "@/types/admin";

/** Result line in AdminForm's save bar, announced to screen readers. */
export function AdminFormStatus<T>({ state }: AdminFormStatusProps<T>) {
  return (
    <p aria-live="polite" className="mr-auto min-h-5 text-[13px] font-medium">
      {state?.ok ? (
        <span className="inline-flex animate-fade-in items-center gap-1.5 text-success-600">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {state.message ?? "Saved."}
        </span>
      ) : state ? (
        <span className="inline-flex animate-fade-in items-center gap-1.5 text-danger-600">
          <AlertCircle className="size-4" aria-hidden="true" />
          {state.message}
        </span>
      ) : null}
    </p>
  );
}
