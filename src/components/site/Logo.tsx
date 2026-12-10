import { Signal } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { ClassNameProps } from "@/types/common";

/** The WiSPA DIGITAL wordmark, set in type. Its gradient follows the section palette. */
export function Logo({ className }: ClassNameProps) {
  return (
    <span className={cn("inline-flex flex-col items-center gap-0.75 leading-none", className)}>
      <span className="relative bg-linear-to-b from-(--logo-from) to-(--logo-to) bg-clip-text font-display text-[25px] leading-none font-extrabold tracking-[-0.01em] text-transparent">
        Wi
        <span className="relative inline-block text-fg [-webkit-text-fill-color:currentColor]">
          S
          <Signal className="absolute bottom-full left-1/2 mb-[0.04em] -ml-[0.52em] w-[1.05em]" />
        </span>
        PA
      </span>
      <small className="pl-[0.42em] font-display text-[8.5px] leading-none font-semibold tracking-[0.42em] text-fg uppercase">Digital</small>
    </span>
  );
}
