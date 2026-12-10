"use client";

import { eyebrowClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { DetailSectionProps } from "@/types/admin";

/** A titled group of read-only fields in a two-column grid (one column on phones). */
export function DetailSection({ title, children }: DetailSectionProps) {
  return (
    <section className="border-t border-line pt-5 first:border-0 first:pt-0">
      {title ? <h3 className={cn(eyebrowClasses, "mb-3.5")}>{title}</h3> : null}
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">{children}</dl>
    </section>
  );
}
