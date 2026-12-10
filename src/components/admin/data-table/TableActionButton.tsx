import { ActionTooltip } from "@/components/admin/data-table/ActionTooltip";
import { tableActionClasses } from "@/lib/ui-classes";
import type { TableActionButtonProps } from "@/types/admin";

/** Icon-only button for a table row, with a tooltip and an accessible name. */
export function TableActionButton({ label, tooltip, onClick, tone = "neutral", disabled, opensDialog, tooltipOpen, children }: TableActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-haspopup={opensDialog ? "dialog" : undefined}
      className={tableActionClasses(tone)}
    >
      {children}
      <ActionTooltip label={tooltip} alert={tooltipOpen} />
    </button>
  );
}
