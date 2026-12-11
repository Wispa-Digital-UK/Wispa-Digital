import { cn } from "@/lib/utils";
import type { TRProps } from "@/types/ui";

/**
 * A body row. `group/row` lets sticky cells (which paint their own background) follow the row's hover;
 * on hover an accent bar marks the row's left edge.
 */
export function TR({ className, ...props }: TRProps) {
  return (
    <tr
      className={cn(
        "group/row transition-colors duration-150 hover:bg-ink-50 [&:last-child>td]:border-b-0",
        "[&>td:first-child]:shadow-[inset_2px_0_0_transparent] [&>td:first-child]:transition-shadow [&>td:first-child]:duration-150 hover:[&>td:first-child]:shadow-[inset_2px_0_0_var(--color-accent-500)]",
        className,
      )}
      {...props}
    />
  );
}
