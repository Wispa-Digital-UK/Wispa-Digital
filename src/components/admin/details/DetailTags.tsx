"use client";

import { EmptyValue } from "@/components/admin/details/EmptyValue";
import { cn } from "@/lib/utils";
import type { DetailTagsProps } from "@/types/admin";

/** Tags or short list items as quiet pills. */
export function DetailTags({ items, outline = false }: DetailTagsProps) {
  if (items.length === 0) return <EmptyValue />;
  return (
    <ul className={cn("flex flex-wrap", outline ? "gap-2" : "gap-1.5")}>
      {items.map((item, index) => (
        <li
          key={`${item}-${index}`}
          className={cn(
            "inline-flex items-center font-medium",
            outline
              ? "min-h-8 rounded-full px-3.5 py-1 text-sm text-ink-900 ring-1 ring-ink-300 ring-inset"
              : "min-h-6 rounded-md bg-ink-100 px-2 py-0.5 text-xs text-ink-700",
          )}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}
