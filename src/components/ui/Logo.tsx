import { cn } from "@/lib/utils";
import type { LogoProps } from "@/types/ui";

/** Text wordmark used until a logo is uploaded in Site Settings. */
export function Logo({ name = "Wispa Digital", tone = "dark", className, labelClassName }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-display text-[15px] font-semibold tracking-tight", tone === "light" ? "text-white" : "text-ink-950", className)}>
      <span
        aria-hidden="true"
        className="grid size-7 place-items-center rounded-lg bg-linear-to-br from-accent-400 to-accent-500 text-[13px] font-bold text-on-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_1px_2px_rgb(10_15_29/0.3)]"
      >
        {name.charAt(0)}
      </span>
      <span className={labelClassName}>{name}</span>
    </span>
  );
}
