import { cn } from "@/lib/utils";
import type { CheckboxProps } from "@/types/ui";

/** A checkbox styled as a switch. Uncontrolled-friendly, so it works in plain forms. */
export function Switch({ className, ...props }: CheckboxProps) {
  return (
    <input
      type="checkbox"
      role="switch"
      className={cn(
        "relative h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-ink-200 shadow-[inset_0_1px_2px_rgb(10_15_29/0.08)] transition-colors duration-200 hover:bg-ink-300",
        "before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:shadow-[0_1px_2px_rgb(10_15_29/0.2)] before:transition-transform before:duration-200",
        "checked:bg-accent-600 checked:hover:bg-accent-700 checked:before:translate-x-4",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
