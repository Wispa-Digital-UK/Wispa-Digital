import { Arrow } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { ButtonInnerProps, SiteButtonSize, SiteButtonVariant } from "@/types/site";
import { Roll } from "./Roll";

const discVariants: Record<SiteButtonVariant, string> = {
  solid: "bg-accent-ink text-accent",
  ghost: "bg-surface-2 text-fg",
};

const discSizes: Record<SiteButtonSize, string> = {
  sm: "size-8.5",
  md: "size-11",
  lg: "size-14.5",
};

/** The label and the arrow disc that sit inside every button. */
export function ButtonInner({ label, variant = "solid", size = "md" }: ButtonInnerProps) {
  return (
    <>
      <Roll text={label} />
      <span
        data-arrow
        className={cn(
          "grid place-items-center overflow-hidden rounded-full transition-colors duration-400 ease-out-expo group-hover:bg-canvas group-hover:text-fg [&_svg]:size-[15px] group-hover:[&_svg]:animate-nudge",
          discVariants[variant],
          discSizes[size],
        )}
      >
        <Arrow />
      </span>
    </>
  );
}
