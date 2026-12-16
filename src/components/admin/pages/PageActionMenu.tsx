"use client";

import { ArrowUpRight, EllipsisVertical, Paintbrush } from "lucide-react";
import Link from "next/link";
import { useCallback, useId, useRef, useState } from "react";
import { useDismiss } from "@/hooks/useDismiss";
import { cn } from "@/lib/utils";
import type { PageActionMenuProps } from "@/types/admin";

const itemClass =
  "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-ink-700 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-950 focus-visible:outline-offset-0 [&_svg]:size-4 [&_svg]:text-ink-400";

/** A page row's "more" menu: open it in the editor, or view it on the live site. */
export function PageActionMenu({ title, editor, path }: PageActionMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, root, button);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`More actions for ${title}`}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "grid size-10 place-items-center rounded-lg border border-line text-ink-500 transition-colors duration-150 hover:border-ink-300 hover:bg-ink-50 hover:text-ink-900",
          open && "border-ink-300 bg-ink-50 text-ink-900",
        )}
      >
        <EllipsisVertical className="size-4" aria-hidden="true" />
      </button>

      <div
        id={menuId}
        hidden={!open}
        className="absolute top-[calc(100%+6px)] right-0 z-30 w-52 origin-top-right animate-fade-in rounded-xl border border-line bg-card p-1.5 shadow-lift"
      >
        <Link href={editor} className={itemClass} onClick={close}>
          <Paintbrush aria-hidden="true" /> Open in editor
        </Link>
        <a href={path} target="_blank" rel="noreferrer" className={itemClass} onClick={close}>
          <ArrowUpRight aria-hidden="true" /> View live page
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
