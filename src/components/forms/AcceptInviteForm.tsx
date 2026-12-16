"use client";

import { AlertCircle, ArrowUpRight, Loader2, Lock } from "lucide-react";
import { startTransition, useActionState } from "react";
import { acceptInviteAction } from "@/app/login/invite/actions";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import type { ActionState } from "@/types/actions";
import type { AcceptInviteFormProps } from "@/types/auth";

const labelTone = "[&>label]:text-[#34424c]";
const fieldIcon = "pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-[#8a97a1] transition-colors peer-focus:text-[#087c82]";
const fieldInput =
  "peer h-[52px] rounded-2xl border-[rgb(6_24_32/0.12)] bg-[#f7f9f9] pl-12 text-[15px] text-[#060b10] shadow-none placeholder:text-[#8a97a1] " +
  "hover:border-[rgb(6_24_32/0.22)] focus:border-[#14b3bb] focus:bg-white focus:ring-[#14b3bb]/20";

/** Sets the password for an invited admin. The email is fixed by the invite. */
export function AcceptInviteForm({ token, email }: AcceptInviteFormProps) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(acceptInviteAction, null);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  return (
    <form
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
        className="group relative isolate mt-3 flex h-14 w-full items-center justify-between overflow-hidden rounded-full bg-[#5ce3df] pr-2 pl-7 font-brand text-[15px] font-bold text-[#02171a] transition-colors duration-500 before:absolute before:inset-0 before:-z-10 before:translate-y-[101%] before:rounded-[inherit] before:bg-[#060b10] before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-white hover:before:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#14b3bb] disabled:pointer-events-none disabled:opacity-70"
      >
        {pending ? "Setting your password…" : "Set password"}
        <span
          aria-hidden="true"
          className="grid size-10 place-items-center rounded-full bg-[#02171a] text-[#5ce3df] transition-colors duration-500 group-hover:bg-[#f3f6f6] group-hover:text-[#060b10]"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowUpRight className="size-4" />}
        </span>
      </button>
    </form>
  );
}
