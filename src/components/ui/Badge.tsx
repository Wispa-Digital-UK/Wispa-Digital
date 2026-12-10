import { cn } from "@/lib/utils";
import type { BadgeProps, BadgeTone } from "@/types/ui";

const tones: Record<BadgeTone, { badge: string; dot: string }> = {
  neutral: { badge: "bg-ink-100 text-ink-700 ring-ink-500/15", dot: "bg-ink-400" },
  accent: { badge: "bg-accent-50 text-accent-700 ring-accent-600/15", dot: "bg-accent-500" },
  success: { badge: "bg-success-50 text-success-700 ring-success-600/20", dot: "bg-success-500" },
  warning: { badge: "bg-warning-50 text-warning-700 ring-warning-600/20", dot: "bg-warning-500" },
  danger: { badge: "bg-danger-50 text-danger-700 ring-danger-600/15", dot: "bg-danger-500" },
};

export function Badge({ tone = "neutral", dot = false, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        tones[tone].badge,
        className,
      )}
    >
      {dot ? <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", tones[tone].dot)} /> : null}
      {children}
    </span>
  );
}
