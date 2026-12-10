import type { IconButtonProps } from "@/types/admin";

/** Small square icon-only button for row tools (move, remove). */
export function IconButton({ label, onClick, disabled, className, children }: IconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`grid size-7 place-items-center rounded-md text-ink-500 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900 disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-4 ${className ?? ""}`}
    >
      {children}
    </button>
  );
}
