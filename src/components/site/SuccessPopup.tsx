"use client";

import { useEffect, useId, useRef } from "react";
import { Check, Close } from "@/components/icons";
import type { SuccessPopupProps } from "@/types/site";

/** How long it stays, the fade in and out included. */
const STAY_MS = 8000;

/** A thank-you card in the middle of the screen over a blurred page. Closes by itself, with the X or with Esc. */
export function SuccessPopup({ title, message, onDone }: SuccessPopupProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const timer = window.setTimeout(() => dialog.close(), STAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onDone}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-message`}
      className="m-auto w-[calc(100%-2rem)] max-w-[500px] animate-popup rounded-panel bg-surface px-6 py-10 text-center text-fg shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] backdrop:bg-[#04070c]/45 backdrop:backdrop-blur-md backdrop:[animation:inherit] motion-reduce:animate-none sm:px-10 sm:py-12"
      style={{ animationDuration: `${STAY_MS}ms` }}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={() => ref.current?.close()}
        className="absolute top-4 right-4 grid size-10 place-items-center rounded-full text-muted transition-colors duration-300 hover:bg-surface-2 hover:text-fg focus-visible:rounded-full focus-visible:outline-offset-0 [&_svg]:size-4.5"
      >
        <Close />
      </button>
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-accent text-accent-ink [&_svg]:size-6" aria-hidden="true">
        <Check />
      </span>
      <h2 id={`${id}-title`} className="mt-6 font-display text-[clamp(22px,5vw,28px)] leading-[1.15] font-bold tracking-[-0.03em] text-balance">
        {title}
      </h2>
      <p id={`${id}-message`} className="mt-4 text-base leading-[1.6] text-pretty text-fg-2">
        {message}
      </p>
    </dialog>
  );
}
