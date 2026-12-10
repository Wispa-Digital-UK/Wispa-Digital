import { magneticProps, siteButtonClasses } from "@/lib/site-button";
import type { ButtonLinkProps } from "@/types/site";
import { ButtonInner } from "./ButtonInner";
import { SiteLink } from "./SiteLink";

/** A pill link with a rolling label. Internal paths use client-side navigation. */
export function ButtonLink({ href, label, variant, size, magnetic = true, className, ...props }: ButtonLinkProps) {
  return (
    <SiteLink href={href} className={siteButtonClasses({ variant, size }, className)} {...magneticProps(magnetic)} {...props}>
      <ButtonInner label={label} variant={variant} size={size} />
    </SiteLink>
  );
}
