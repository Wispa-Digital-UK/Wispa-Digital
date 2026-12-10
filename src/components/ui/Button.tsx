import { buttonClasses } from "@/lib/ui-classes";
import type { ButtonProps } from "@/types/ui";

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}
