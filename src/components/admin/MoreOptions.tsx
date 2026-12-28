"use client";

import { ChevronDown } from "lucide-react";
import { useContext } from "react";
import { AdminFormContext } from "@/components/admin/admin-form-context";
import { cn } from "@/lib/utils";
import type { MoreOptionsProps } from "@/types/admin";

/** Fields most people never need, folded away. Opens by itself when one is in use, or has an error to fix. */
export function MoreOptions({ label, hint, open = false, fields = [], className, children }: MoreOptionsProps) {
  const { errors } = useContext(AdminFormContext);
  return (
    <details open={open || fields.some((name) => errors[name])} className="group/more">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg text-[13px] font-medium text-accent-700 hover:underline [&::-webkit-details-marker]:hidden">
        <ChevronDown className="size-4 transition-transform duration-150 group-open/more:rotate-180" aria-hidden="true" />
        {label}
        {hint ? <span className="font-normal text-ink-500">{hint}</span> : null}
      </summary>
      <div className={cn("mt-4", className)}>{children}</div>
    </details>
  );
}
