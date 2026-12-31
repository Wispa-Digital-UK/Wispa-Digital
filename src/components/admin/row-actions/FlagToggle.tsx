"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/hooks/useToast";
import type { FlagToggleProps } from "@/types/admin";

/** Optimistic on/off switch for published / open / featured flags. */
export function FlagToggle({ checked, action, label, notify = false }: FlagToggleProps) {
  const router = useRouter();
  const toast = useToast();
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
            if (notify && result.ok && result.message) toast(result.message);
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
