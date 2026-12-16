"use client";

import { useCallback, useRef, useState } from "react";
import { ToastContext } from "@/components/admin/toast/toast-context";
import { ToastItem } from "@/components/admin/toast/ToastItem";
import type { ChildrenProps } from "@/types/common";
import type { Toast, ToastTone } from "@/types/ui";

/** At most this many toasts show at once; older ones make way. */
const MAX_TOASTS = 4;

/** Gives the admin `useToast()` and shows the toasts in the bottom-right corner (bottom-centre on phones). */
export function ToastProvider({ children }: ChildrenProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);

  const show = useCallback(
    (message: string, tone: ToastTone = "success") => {
      const id = ++nextId.current;
      setToasts((current) => [...current.slice(1 - MAX_TOASTS), { id, tone, message }]);
      window.setTimeout(() => dismiss(id), tone === "error" ? 7000 : 4000);
    },
    [dismiss],
  );

  return (
    <ToastContext value={show}>
      {children}
      <ol
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-80 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-96 sm:items-end"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </ol>
    </ToastContext>
  );
}
