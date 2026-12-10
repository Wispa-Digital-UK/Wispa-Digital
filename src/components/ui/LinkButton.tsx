import Link from "next/link";
import { buttonClasses } from "@/lib/ui-classes";
import type { LinkButtonProps } from "@/types/ui";

export function LinkButton({ variant, size, className, ...props }: LinkButtonProps) {
  return <Link className={buttonClasses(variant, size, className)} {...props} />;
}
