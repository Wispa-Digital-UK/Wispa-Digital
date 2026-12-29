"use client";

import { useCallback, useRef, useState } from "react";
import { ToastContext } from "@/components/admin/toast/toast-context";
import { ToastItem } from "@/components/admin/toast/ToastItem";
import type { ChildrenProps } from "@/types/common";
import type { Toast, ToastExtra, ToastTone } from "@/types/ui";

/** At most this many toasts show at once; older ones make way. */
const MAX_TOASTS = 4;

/** How long each kind of toast stays: errors and news (a new message, say) longer than a plain "Saved". */
const DURATION: Record<ToastTone, number> = { success: 4000, info: 4000, error: 7000, message: 9000 };

/** Long enough to read and reach a button in the toast, by keyboard too. Never under 10 seconds: Undo is one of them. */
const WITH_ACTIONS = 12_000;

/**
 * Gives `useToast()` to the admin and the portal and shows the toasts in the top-right corner (top-centre on phones),
 * the newest on top.
 */
export function ToastProvider({ children }: ChildrenProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);

  const show = useCallback(
    (message: string, tone: ToastTone = "success", extra: ToastExtra = {}) => {
      const id = ++nextId.current;
      setToasts((current) => [...current.slice(1 - MAX_TOASTS), { id, tone, message, stay: extra.actions?.length ? WITH_ACTIONS : DURATION[tone], ...extra }]);
    },
    [],
  );

  return (
    <ToastContext value={show}>
      {children}
      <ol
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-3 top-3 z-80 flex flex-col-reverse items-center gap-2 sm:inset-x-auto sm:top-5 sm:right-5 sm:w-96 sm:items-end"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </ol>
    </ToastContext>
  );
}
