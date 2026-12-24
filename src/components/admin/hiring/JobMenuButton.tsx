"use client";

import { useRowAction } from "@/hooks/useRowAction";
import { cn } from "@/lib/utils";
import type { JobMenuButtonProps } from "@/types/hiring";

/** A job menu item that runs at once; the result shows as a toast and the list refreshes. */
export function JobMenuButton({ action, label, icon: Icon, disabled, onDone }: JobMenuButtonProps) {
  const { run, pending } = useRowAction(action, { onSuccess: onDone });
  return (
    <button
      type="button"
      role="menuitem"
      onClick={run}
      disabled={disabled || pending}
      aria-busy={pending}
      className={cn(
        "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium text-ink-700 transition-colors duration-150",
        "hover:bg-paper hover:text-ink-950 focus-visible:bg-paper focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45",
      )}
    >
      <Icon className="size-4 text-ink-500" strokeWidth={1.75} aria-hidden="true" />
      {pending ? `${label}…` : label}
    </button>
  );
}
