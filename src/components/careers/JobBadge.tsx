import { cn } from "@/lib/utils";
import type { JobBadgeProps } from "@/types/site";

/** A small coloured pill: a job's department, location, type or salary. */
export function JobBadge({ label, tone }: JobBadgeProps) {
  return (
    <span className={cn("inline-flex h-7 items-center rounded-full px-3 text-[12.5px] leading-none font-semibold whitespace-nowrap ring-1 ring-inset", tone)}>
      {label}
    </span>
  );
}
