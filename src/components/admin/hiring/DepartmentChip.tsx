import { departmentColors } from "@/config/hiring";
import { cn } from "@/lib/utils";
import type { DepartmentChipProps } from "@/types/hiring";

/** A department's name in its colour. */
export function DepartmentChip({ name, color, className }: DepartmentChipProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 max-w-full items-center gap-1.5 rounded-md px-2 text-xs font-medium ring-1 ring-inset",
        departmentColors[color].chip,
        className,
      )}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", departmentColors[color].dot)} aria-hidden="true" />
      <span className="truncate">{name}</span>
    </span>
  );
}
