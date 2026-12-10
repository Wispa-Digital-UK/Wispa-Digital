import { cn } from "@/lib/utils";
import type { CheckboxProps } from "@/types/ui";

export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <input
      type="checkbox"
      className={cn("size-4 cursor-pointer rounded border-ink-300 text-accent-600 accent-accent-600 focus-visible:outline-accent-500", className)}
      {...props}
    />
  );
}
