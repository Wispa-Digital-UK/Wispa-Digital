import { cn } from "@/lib/utils";
import type { TableProps } from "@/types/ui";

/**
 * A bordered grid that scrolls sideways on narrow screens rather than squeezing its columns.
 * Borders sit on the cells (separate model), so a sticky column keeps its edges while scrolling.
 */
export function Table({ className, wrapperRef, ...props }: TableProps) {
  return (
    <div ref={wrapperRef} className="overflow-x-auto overscroll-x-contain">
      <table className={cn("w-full border-separate border-spacing-0 text-left text-sm", className)} {...props} />
    </div>
  );
}
