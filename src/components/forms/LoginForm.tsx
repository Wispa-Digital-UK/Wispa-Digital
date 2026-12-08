"use client";

import { AlertCircle } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { signInAction } from "@/app/login/actions";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import type { ActionState } from "@/types/actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(signInAction, null);
  const [email, setEmail] = useState("");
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
        <div className="flex gap-2 rounded-lg border border-danger-600/20 bg-danger-50 px-3 py-2.5 text-sm text-danger-700" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.message}
        </div>
      ) : null}

      <FormField label="Email" htmlFor="email" error={errors.email?.[0]}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-desc" : undefined}
        />
      </FormField>

      <FormField label="Password" htmlFor="password" error={errors.password?.[0]}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? "password-desc" : undefined}
        />
      </FormField>

      {next ? <input type="hidden" name="next" value={next} /> : null}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
