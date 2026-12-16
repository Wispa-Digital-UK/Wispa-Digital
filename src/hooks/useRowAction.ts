"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useToast } from "@/hooks/useToast";
import type { ActionResult } from "@/types/actions";
import type { RowActionOptions } from "@/types/admin";

/**
 * Runs a bound Server Action from a button: tracks pending and the error message, then refreshes the
 * page (or navigates) on success so the server-rendered list shows the change. The result's message
 * (or the error) also shows as a toast.
 */
export function useRowAction(action: () => Promise<ActionResult>, { redirectTo, onSuccess }: RowActionOptions = {}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const run = () =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        // An update after `await` leaves the transition unless wrapped again; wrapping it makes the
        // message commit in the same render that ends `pending`, so the button is never shown
        // disabled next to its error.
        startTransition(() => setError(result.message));
        toast(result.message, "error");
        return;
      }
      setError(null);
      if (result.message) toast(result.message);
      onSuccess?.();
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    });

  return { run, pending, error, clearError: () => setError(null) };
}
