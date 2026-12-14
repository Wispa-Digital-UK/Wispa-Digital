import { Arrow } from "@/components/icons";
import { textLinkClasses } from "@/lib/site-button";
import { cn } from "@/lib/utils";
import type { TextLinkProps } from "@/types/site";
import { Roll } from "./Roll";
import { SiteLink } from "./SiteLink";

/** An underlined text link whose line redraws on hover. */
export function TextLink({ href, label, arrow = "ne", roll = true, className, ...props }: TextLinkProps) {
  return (
    <SiteLink href={href} className={cn(textLinkClasses, className)} {...props}>
      {roll ? <Roll text={label} /> : label}
      {arrow ? <Arrow dir={arrow} /> : null}
    </SiteLink>
  );
}
