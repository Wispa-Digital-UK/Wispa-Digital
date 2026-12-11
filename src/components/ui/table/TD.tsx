import { cn } from "@/lib/utils";
import type { TDProps } from "@/types/ui";

export function TD({ className, ...props }: TDProps) {
  return <td className={cn("border-b border-line px-4 py-4 align-middle text-ink-800 tabular-nums first:pl-5 last:pr-5", className)} {...props} />;
}
