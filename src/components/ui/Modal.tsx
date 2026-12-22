"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { eyebrowClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { ModalProps } from "@/types/ui";

const sizes = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-3xl", xl: "max-w-5xl" };

/** Native <dialog>: focus trapping, Esc and inert background come for free. */
export function Modal({ open, onClose, title, description, size = "md", footer, icon, eyebrow, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      // Close on the backdrop only when the press starts there too: ending a text selection outside the box
      // shouldn't throw away what was typed.
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === ref.current;
      }}
      onClick={(event) => {
        if (event.target === ref.current && pressedBackdrop.current) onClose();
        pressedBackdrop.current = false;
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] overflow-hidden rounded-panel border border-line bg-card p-0 text-ink-900 shadow-lift backdrop:bg-night/40 backdrop:backdrop-blur-sm",
        // A dialog inherits text styles from where it sits in the DOM (e.g. a right-aligned table cell), so reset them.
        "text-start whitespace-normal",
        "open:animate-fade-in",
        sizes[size],
      )}
    >
      {open ? (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div className="flex min-w-0 items-center gap-4">
              {icon ? (
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent-500/10 text-accent-500 [&_svg]:size-6" aria-hidden="true">
                  {icon}
                </span>
              ) : null}
              <div className="min-w-0">
                {eyebrow ? <p className={eyebrowClasses}>{eyebrow}</p> : null}
                <h2 id={titleId} className={cn("leading-6 font-semibold", icon ? "text-lg" : "text-base")}>
                  {title}
                </h2>
                {description ? (
                  <p id={descriptionId} className="mt-0.5 text-[13px] text-ink-500">
                    {description}
                  </p>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 grid size-8 place-items-center rounded-lg text-ink-500 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900"
              aria-label="Close"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {footer ? <div className="flex justify-end gap-2 border-t border-line bg-ink-50/70 px-6 py-3">{footer}</div> : null}
        </div>
      ) : null}
    </dialog>
  );
}
