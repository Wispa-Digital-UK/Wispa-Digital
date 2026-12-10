"use client";

import type { TableActionsProps } from "@/types/admin";

/** A row's action buttons, right-aligned and grouped under one accessible name. Keep Delete last. */
export function TableActions({ label, children }: TableActionsProps) {
  return (
    <div role="group" aria-label={`Actions for ${label}`} className="flex items-center justify-center gap-1.5">
      {children}
    </div>
  );
}
