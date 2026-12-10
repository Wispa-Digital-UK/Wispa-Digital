import { magneticProps, siteButtonClasses } from "@/lib/site-button";
import type { SiteButtonProps } from "@/types/site";
import { ButtonInner } from "./ButtonInner";

export function Button({ label, variant, size, magnetic = true, className, type = "button", ...props }: SiteButtonProps) {
  return (
    <button type={type} className={siteButtonClasses({ variant, size }, className)} {...magneticProps(magnetic)} {...props}>
      <ButtonInner label={label} variant={variant} size={size} />
    </button>
  );
}
