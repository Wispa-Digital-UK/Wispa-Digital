import { jobStatuses } from "@/config/hiring";
import { cn } from "@/lib/utils";
import type { JobStatusBadgeProps } from "@/types/hiring";

/** A job's status as a pill: its dot and name, with what it means on hover. */
export function JobStatusBadge({ status, className }: JobStatusBadgeProps) {
  const config = jobStatuses[status];
  return (
    <span
      title={config.hint}
      className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset", config.chip, className)}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", config.dot)} aria-hidden="true" />
      {config.label}
    </span>
  );
}
