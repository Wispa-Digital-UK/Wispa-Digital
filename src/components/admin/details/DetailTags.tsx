"use client";

import { EmptyValue } from "@/components/admin/details/EmptyValue";
import type { DetailTagsProps } from "@/types/admin";

/** Tags or short list items as quiet pills. */
export function DetailTags({ items }: DetailTagsProps) {
  if (items.length === 0) return <EmptyValue />;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="inline-flex min-h-6 items-center rounded-md bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-700">
          {item}
        </li>
      ))}
    </ul>
  );
}
