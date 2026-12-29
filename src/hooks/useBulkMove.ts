"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useToast } from "@/hooks/useToast";
import { askWhy } from "@/lib/decisions";
import type { BulkMoveOptions } from "@/types/hiring";
import type { ApplicationStatus } from "@/types/models/inbox";
import type { AskedBulkMove, ReasonDialogProps } from "@/types/scoring";

/** Moves several people to one stage: names them first, and asks one shared reason when any of the moves needs one. */
export function useBulkMove({ people, action, onDone }: BulkMoveOptions) {
  const router = useRouter();
  const toast = useToast();
  const [asked, setAsked] = useState<AskedBulkMove | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const ask = (ids: string[], to: ApplicationStatus) => {
    setError(null);
    setAsked({ ...askWhy(people.filter((person) => ids.includes(person.id)), to), ids });
  };

  const confirm = (reason: string) => {
    if (!asked) return;
    startTransition(async () => {
      const result = await action(asked.ids, asked.to, reason || undefined);
      startTransition(() => {
        setError(result.ok ? null : result.message);
        // The suggestion changed since the page was opened: ask for the reason after all.
        if (result.ok) setAsked(null);
        else if (result.fieldErrors?.reason && !asked.against && !asked.back) setAsked({ ...asked, against: 1 });
      });
      if (!result.ok) return;
      if (result.message) toast(result.message, "success");
      onDone();
      router.refresh();
    });
  };

  const dialog: ReasonDialogProps = { asked, pending, error, onCancel: () => setAsked(null), onConfirm: confirm };
  return { ask, dialog, pending };
}
