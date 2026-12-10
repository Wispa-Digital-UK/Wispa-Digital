import { Arrow } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { TextLinkProps } from "@/types/site";
import { Roll } from "./Roll";
import { SiteLink } from "./SiteLink";

const classes =
  "relative inline-flex items-center gap-2.5 py-1.5 text-[15.5px] font-semibold [--roll:var(--accent)] [&_svg]:size-[13px] " +
  "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-right after:bg-current after:transition-transform after:duration-600 after:ease-out-expo " +
  "hover:after:origin-left hover:after:scale-x-0 hover:after:animate-line-in";

/** An underlined text link whose line redraws on hover. */
export function TextLink({ href, label, arrow = "ne", roll = true, className, ...props }: TextLinkProps) {
  return (
    <SiteLink href={href} className={cn(classes, className)} {...props}>
      {roll ? <Roll text={label} /> : label}
      {arrow ? <Arrow dir={arrow} /> : null}
    </SiteLink>
  );
}
