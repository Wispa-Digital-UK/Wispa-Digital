import { cn } from "@/lib/utils";
import type { TRProps } from "@/types/ui";

export function TR({ className, ...props }: TRProps) {
  return <tr className={cn("border-b border-line transition-colors duration-150 last:border-0 hover:bg-ink-50/70", className)} {...props} />;
}
