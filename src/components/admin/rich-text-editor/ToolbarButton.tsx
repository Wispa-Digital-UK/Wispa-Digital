import { cn } from "@/lib/utils";
import type { ToolbarButtonProps } from "@/types/admin";

export function ToolbarButton({ label, active, disabled, onClick, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "grid size-8 place-items-center rounded-md text-ink-600 transition-colors hover:bg-card hover:text-ink-950 disabled:opacity-30 [&_svg]:size-4",
        active && "bg-card text-accent-700 shadow-xs",
      )}
    >
      {children}
    </button>
  );
}
