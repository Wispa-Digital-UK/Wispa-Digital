import Link from "next/link";
import type { ComponentProps } from "react";
import { Arrow } from "@/components/Icons";
import { cn } from "@/lib/utils";
import { Roll } from "./Roll";

type ArrowDir = "ne" | "e" | "s" | "w";

type TextLinkProps = Omit<ComponentProps<"a">, "href" | "children"> & {
  href: string;
  label: string;
  /** Direction of the trailing arrow, or false for none. */
  arrow?: ArrowDir | false;
  /** Roll the letters on hover. Off for long plain-text links such as email addresses in copy. */
  roll?: boolean;
};

const classes =
  "relative inline-flex items-center gap-2.5 py-1.5 text-[15.5px] font-semibold [--roll:var(--accent)] [&_svg]:size-[13px] " +
  "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-right after:bg-current after:transition-transform after:duration-600 after:ease-out-expo " +
  "hover:after:origin-left hover:after:scale-x-0 hover:after:animate-line-in";

/** An underlined text link whose line redraws on hover. */
export function TextLink({ href, label, arrow = "ne", roll = true, className, ...props }: TextLinkProps) {
  const content = (
    <>
      {roll ? <Roll text={label} /> : label}
      {arrow ? <Arrow dir={arrow} /> : null}
    </>
  );

  if (href.startsWith("/")) {
    return (
      <Link href={href} className={cn(classes, className)} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <a href={href} className={cn(classes, className)} {...props}>
      {content}
    </a>
  );
}
