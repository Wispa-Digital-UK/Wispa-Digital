"use client";

import { AlertCircle, ArrowUpRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import { startTransition, useActionState } from "react";
import { portalForgotPasswordAction } from "@/app/portal/actions";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { authFieldIcon, authFieldInput, authLabelTone, authSubmitClasses, authSubmitDiscClasses } from "@/lib/ui-classes";
import type { ActionState } from "@/types/actions";

/** Asks the team for a new password. Once sent, the form gives way to the same answer for every address. */
export function PortalForgotPasswordForm() {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(portalForgotPasswordAction, null);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  if (state?.ok) {
    return (
      <p className="flex gap-2.5 rounded-2xl border border-[#14b3bb]/25 bg-[#14b3bb]/[0.08] px-4 py-3 text-sm text-[#087c82]" role="status">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {state.message}
      </p>
    );
  }

  return (
    <form
      method="post"
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => dispatch(formData));
      }}
    >
      {state && !state.ok ? (
        <div className="flex gap-2.5 rounded-2xl border border-danger-600/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.message}
        </div>
      ) : null}

      <FormField label="Email address" htmlFor="email" error={errors.email?.[0]} className={authLabelTone}>
        <div className="relative">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@company.com"
            required
            autoFocus
            className={authFieldInput}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-desc" : undefined}
          />
          <Mail className={authFieldIcon} aria-hidden="true" />
        </div>
      </FormField>

      <button type="submit" disabled={pending} className={authSubmitClasses}>
        {pending ? "Sending…" : "Ask for a new password"}
        <span aria-hidden="true" className={authSubmitDiscClasses}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowUpRight className="size-4" />}
        </span>
      </button>
    </form>
  );
}
