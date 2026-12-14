import { textLinkClasses } from "@/lib/site-button";
import { cn } from "@/lib/utils";
import type { TextButtonProps } from "@/types/site";
import { Roll } from "./Roll";

/** A button that looks like a TextLink, for actions on the page rather than navigation. */
export function TextButton({ label, className, type = "button", ...props }: TextButtonProps) {
  return (
    <button type={type} className={cn(textLinkClasses, "cursor-pointer", className)} {...props}>
      <Roll text={label} />
    </button>
  );
}
