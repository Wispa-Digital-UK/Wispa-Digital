import { cn } from "@/lib/utils";
import type { THProps } from "@/types/ui";

export function TH({ className, ...props }: THProps) {
  return (
    <th
      scope="col"
      className={cn("h-10 px-4 text-xs font-medium whitespace-nowrap text-ink-500 first:pl-5 last:pr-5", className)}
      {...props}
    />
  );
}
