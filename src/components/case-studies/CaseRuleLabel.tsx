import { cn } from "@/lib/utils";
import type { CaseRuleLabelProps } from "@/types/site";

/** A small accent label led by a short rule, like a callout on a drawing: "— Fig. 01 — Homepage".
 *  Inside a revealing block its text resolves with the same scramble as the section labels. */
export function CaseRuleLabel({ as: Tag = "p", children, className }: CaseRuleLabelProps) {
  return (
    <Tag className={cn("type-label flex items-center gap-4 leading-[1.4] text-accent before:h-px before:w-9 before:shrink-0 before:bg-current", className)}>
      <span data-scramble>{children}</span>
    </Tag>
  );
}
