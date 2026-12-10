import { cn } from "@/lib/utils";
import type { TDProps } from "@/types/ui";

export function TD({ className, ...props }: TDProps) {
  return <td className={cn("px-4 py-3.5 align-middle text-ink-800 tabular-nums first:pl-5 last:pr-5", className)} {...props} />;
}
