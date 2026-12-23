"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import type { ShowMoreListProps } from "@/types/ui";

/**
 * A list that grows every day (emails, history, updates, past meetings) cut to its newest few, with a button under it
 * for the rest and back. The rows come rendered from the server; a list only one longer than the cut shows in full.
 */
export function ShowMoreList({ items, initial = 5, noun, as: List = "ul", className, footerClassName }: ShowMoreListProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const hidden = items.length > initial + 1 ? items.length - initial : 0;
  return (
    <>
      <List id={id} className={className}>
        {open || !hidden ? items : items.slice(0, initial)}
      </List>
      {hidden ? (
        <div className={cn("pt-3", footerClassName)}>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((value) => !value)}
            className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line text-[13px] font-medium text-ink-600 transition-colors duration-150 hover:border-ink-300 hover:bg-ink-50 hover:text-ink-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
          >
            {open ? "Show fewer" : `Show ${hidden} more ${noun}`}
            <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  );
}
