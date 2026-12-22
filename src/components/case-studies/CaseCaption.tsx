import { cn } from "@/lib/utils";
import type { CaseCaptionProps } from "@/types/site";

/** The quiet line under a figure. */
export function CaseCaption({ children, className }: CaseCaptionProps) {
  return <figcaption className={cn("mt-4 text-[14.5px] leading-[1.5] text-muted", className)}>{children}</figcaption>;
}
