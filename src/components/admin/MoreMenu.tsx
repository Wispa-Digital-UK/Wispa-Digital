"use client";

import { useId, useState } from "react";
import { usePopover } from "@/hooks/usePopover";
import { cn } from "@/lib/utils";
import type { MoreMenuProps } from "@/types/admin";

/** The panel's width in pixels (w-60). */
const WIDTH = 240;

/** A button that opens a short menu, on whichever side has room. Picking something closes it. */
export function MoreMenu({ label, button: content, buttonClassName, children }: MoreMenuProps) {
  const { open, setOpen, root, button } = usePopover();
  const [toLeft, setToLeft] = useState(false);
  const menuId = useId();
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div
      ref={root}
      className="relative shrink-0"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        // Inside the applicant drawer, Escape closes the menu first. The drawer listens on the document, where React does too.
        event.nativeEvent.stopImmediatePropagation();
        close();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={(event) => {
          // Safari doesn't focus a clicked button, and Escape and Tab start from the focus.
          event.currentTarget.focus();
          setToLeft(event.currentTarget.getBoundingClientRect().left + WIDTH > window.innerWidth - 16);
          setOpen((value) => !value);
        }}
        className={buttonClassName}
      >
        {content}
      </button>
      <ul
        id={menuId}
        role="menu"
        aria-label={label}
        hidden={!open}
        onClick={close}
        className={cn(
          "absolute top-[calc(100%+8px)] z-30 w-60 animate-fade-in rounded-2xl border border-line bg-card p-1.5 shadow-lift",
          toLeft ? "right-0 origin-top-right" : "left-0 origin-top-left",
        )}
      >
        {children}
      </ul>
    </div>
  );
}
