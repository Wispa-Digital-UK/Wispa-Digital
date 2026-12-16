"use client";

import { AlertCircle, ArrowUpRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { signInAction } from "@/app/login/actions";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import type { ActionState } from "@/types/actions";
import type { LoginFormProps } from "@/types/auth";

/* Public-site tokens: light band ink #060b10 / #687681, accent #087c82 / #14b3bb, hero accent #5ce3df on #02171a. */
const labelTone = "[&>label]:text-[#34424c]";
const fieldIcon = "pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-[#8a97a1] transition-colors peer-focus:text-[#087c82]";
const fieldInput =
  "peer h-[52px] rounded-2xl border-[rgb(6_24_32/0.12)] bg-[#f7f9f9] pl-12 text-[15px] text-[#060b10] shadow-none placeholder:text-[#8a97a1] " +
  "hover:border-[rgb(6_24_32/0.22)] focus:border-[#14b3bb] focus:bg-white focus:ring-[#14b3bb]/20";

export function LoginForm({ next, email: initialEmail = "" }: LoginFormProps) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(signInAction, null);
  const [email, setEmail] = useState(initialEmail);
  const [showPassword, setShowPassword] = useState(false);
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
          {state.message}
        </div>
      ) : null}

      <FormField label="Email address" htmlFor="email" error={errors.email?.[0]} className={labelTone}>
        <div className="relative">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@wispadigital.com"
            required
            autoFocus
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={fieldInput}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-desc" : undefined}
          />
          <Mail className={fieldIcon} aria-hidden="true" />
        </div>
      </FormField>

      <FormField label="Password" htmlFor="password" error={errors.password?.[0]} className={labelTone}>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            className={`${fieldInput} pr-14`}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "password-desc" : undefined}
          />
          <Lock className={fieldIcon} aria-hidden="true" />
          <button
            type="button"
            onClick={() => setShowPassword((shown) => !shown)}
            className="absolute top-1/2 right-2.5 grid size-9 -translate-y-1/2 place-items-center rounded-xl text-[#8a97a1] transition-colors hover:bg-[#e9eeee] hover:text-[#060b10] focus-visible:outline-2 focus-visible:outline-[#14b3bb]"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            aria-controls="password"
          >
            {showPassword ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
          </button>
        </div>
      </FormField>

      {next ? <input type="hidden" name="next" value={next} /> : null}

      {/* The website's primary button: teal pill, dark arrow disc; a dark fill rises on hover. */}
      <button
        type="submit"
        disabled={pending}
        className="group relative isolate mt-3 flex h-14 w-full items-center justify-between overflow-hidden rounded-full bg-[#5ce3df] pr-2 pl-7 font-brand text-[15px] font-bold text-[#02171a] transition-colors duration-500 before:absolute before:inset-0 before:-z-10 before:translate-y-[101%] before:rounded-[inherit] before:bg-[#060b10] before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-white hover:before:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#14b3bb] disabled:pointer-events-none disabled:opacity-70"
      >
        {pending ? "Signing in…" : "Sign in"}
        <span
          aria-hidden="true"
          className="grid size-10 place-items-center rounded-full bg-[#02171a] text-[#5ce3df] transition-colors duration-500 group-hover:bg-[#f3f6f6] group-hover:text-[#060b10]"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />}
        </span>
      </button>
    </form>
  );
}
