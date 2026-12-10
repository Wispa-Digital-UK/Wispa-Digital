import { cn } from "@/lib/utils";
import type { THProps } from "@/types/ui";

export function TH({ className, ...props }: THProps) {
  return (
    <th
      scope="col"
      className={cn(
        "h-12 border-r border-b border-line bg-ink-50 px-4 text-[13px] font-semibold whitespace-nowrap text-ink-900 last:border-r-0 first:pl-5 last:pr-5",
        className,
      )}
      {...props}
    />
  );
}
