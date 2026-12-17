"use client";

import { EmptyValue } from "@/components/admin/details/EmptyValue";
import { cn } from "@/lib/utils";
import type { DetailTextProps } from "@/types/admin";

/** Longer plain text (messages, bios, excerpts) in a soft panel, keeping its line breaks. */
export function DetailText({ text, className }: DetailTextProps) {
  if (!text?.trim()) return <EmptyValue />;
  return (
    <p className={cn("rounded-xl bg-ink-50 px-4 py-3 text-sm leading-6 whitespace-pre-wrap text-ink-800 ring-1 ring-line ring-inset", className)}>{text}</p>
  );
}
