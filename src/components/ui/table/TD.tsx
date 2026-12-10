import { cn } from "@/lib/utils";
import type { TDProps } from "@/types/ui";

export function TD({ className, ...props }: TDProps) {
  return (
    <td
      className={cn("border-r border-b border-line px-4 py-3.5 align-middle text-ink-800 tabular-nums last:border-r-0 first:pl-5 last:pr-5", className)}
      {...props}
    />
  );
}
