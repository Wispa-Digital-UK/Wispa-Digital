import Link from "next/link";
import { ActionTooltip } from "@/components/admin/data-table/ActionTooltip";
import { tableActionClasses } from "@/lib/ui-classes";
import type { LinkActionProps } from "@/types/admin";

/** Icon link for a table row, with a tooltip and an accessible name. */
export function LinkAction({ href, label, tooltip, children }: LinkActionProps) {
  return (
    <Link href={href} aria-label={label} className={tableActionClasses()}>
      {children}
      <ActionTooltip label={tooltip} />
    </Link>
  );
}
