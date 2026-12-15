import Link from "next/link";
import { cn } from "@/lib/utils";
import type { BreadcrumbProps } from "@/types/site";

const crumbLink = "text-fg-2 transition-colors duration-300 ease-[ease] hover:text-accent";

/** Wispa, then the parent page if there is one, then the page itself. */
export function Breadcrumb({ parent, current, className, ...props }: BreadcrumbProps) {
  return (
    <nav className={cn("flex flex-wrap gap-x-2.5 gap-y-2 text-[13.5px] leading-none font-medium text-muted", className)} aria-label="Breadcrumb" {...props}>
      <Link href="/" className={crumbLink}>
        Wispa
      </Link>
      <span aria-hidden="true">/</span>
      {parent ? (
        <>
          <Link href={parent.href} className={crumbLink}>
            {parent.label}
          </Link>
          <span aria-hidden="true">/</span>
        </>
      ) : null}
      <span aria-current="page" className="text-fg">
        {current}
      </span>
    </nav>
  );
}
