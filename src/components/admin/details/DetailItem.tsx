"use client";

import { EmptyValue } from "@/components/admin/details/EmptyValue";
import { cn } from "@/lib/utils";
import type { DetailItemProps } from "@/types/admin";

/** One read-only field: a small label over its value. An empty value reads as "Not set". */
export function DetailItem({ label, wide = false, icon, children }: DetailItemProps) {
  const empty = children === null || children === undefined || children === "" || children === false;
  const field = (
    <>
      <dt className="text-xs font-medium text-ink-500">{label}</dt>
      <dd className="mt-1 text-sm leading-6 break-words text-ink-900">{empty ? <EmptyValue /> : children}</dd>
    </>
  );
  return (
    <div className={cn("min-w-0", wide && "sm:col-span-2", icon && "flex gap-3")}>
      {icon ? (
        <>
          <span className="mt-0.5 shrink-0 text-ink-500 [&_svg]:size-5" aria-hidden="true">
            {icon}
          </span>
          <div className="min-w-0">{field}</div>
        </>
      ) : (
        field
      )}
    </div>
  );
}
