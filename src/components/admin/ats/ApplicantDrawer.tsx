"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef } from "react";
import type { ApplicantDrawerProps } from "@/types/admin";

/**
 * The applicant drawer: a native modal <dialog> sliding in from the right, so focus trapping, Esc
 * and the inert page behind come for free. Its content is rendered on the server; closing it
 * goes back to the board or list it was opened from.
 */
export function ApplicantDrawer({ title, closeHref, children }: ApplicantDrawerProps) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const close = () => router.push(closeHref, { scroll: false });

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[560px] animate-drawer bg-transparent p-0 text-ink-900 backdrop:bg-night/35 backdrop:backdrop-blur-[3px] sm:p-3"
    >
      <div className="flex h-full flex-col overflow-hidden bg-card shadow-lift sm:rounded-[28px]">
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          <h2 id={titleId} className="truncate text-base font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="-mr-2 grid size-9 place-items-center rounded-full text-ink-500 transition-colors duration-150 hover:bg-paper hover:text-ink-950"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </dialog>
  );
}
