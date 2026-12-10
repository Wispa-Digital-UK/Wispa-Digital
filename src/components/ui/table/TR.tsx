import { cn } from "@/lib/utils";
import type { TRProps } from "@/types/ui";

/** A body row. `group/row` lets sticky cells (which paint their own background) follow the row's hover. */
export function TR({ className, ...props }: TRProps) {
  return <tr className={cn("group/row transition-colors duration-150 hover:bg-ink-50 [&:last-child>td]:border-b-0", className)} {...props} />;
}
