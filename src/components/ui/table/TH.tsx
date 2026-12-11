import { cn } from "@/lib/utils";
import type { THProps } from "@/types/ui";

export function TH({ className, ...props }: THProps) {
  return (
    <th
      scope="col"
      className={cn(
        "h-11 border-b border-line bg-ink-50/70 px-4 text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap text-ink-500 uppercase first:pl-5 last:pr-5",
        className,
      )}
      {...props}
    />
  );
}
