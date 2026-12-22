"use client";

import { AlertCircle, ArrowUpRight, Loader2, Lock } from "lucide-react";
import { startTransition, useActionState } from "react";
import { acceptInviteAction } from "@/app/login/invite/actions";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { authFieldIcon as fieldIcon, authFieldInput as fieldInput, authLabelTone as labelTone, authSubmitClasses, authSubmitDiscClasses } from "@/lib/ui-classes";
import type { ActionState } from "@/types/actions";
import type { AcceptInviteFormProps } from "@/types/auth";

/** Sets the password for an invited admin, or a client invited to the portal. The email is fixed by the invite. */
export function AcceptInviteForm({ token, email, action = acceptInviteAction }: AcceptInviteFormProps) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(action, null);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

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
          {errors.token?.[0] ?? state.message}
        </div>
      ) : null}

      <input type="hidden" name="token" value={token} />
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />

      <FormField label="New password" htmlFor="password" error={errors.password?.[0]} hint="At least 10 characters." className={labelTone}>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            autoFocus
            className={fieldInput}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby="password-desc"
          />
          <Lock className={fieldIcon} aria-hidden="true" />
        </div>
      </FormField>

      <FormField label="Type it again" htmlFor="confirmPassword" error={errors.confirmPassword?.[0]} className={labelTone}>
        <div className="relative">
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            className={fieldInput}
            aria-invalid={errors.confirmPassword ? true : undefined}
            aria-describedby={errors.confirmPassword ? "confirmPassword-desc" : undefined}
          />
          <Lock className={fieldIcon} aria-hidden="true" />
        </div>
      </FormField>

      <button
        type="submit"
        disabled={pending}
        className={authSubmitClasses}
      >
        {pending ? "Setting your password…" : "Set password"}
        <span
          aria-hidden="true"
          className={authSubmitDiscClasses}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowUpRight className="size-4" />}
        </span>
      </button>
    </form>
  );
}
