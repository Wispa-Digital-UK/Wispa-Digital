import Link from "next/link";
import { cn } from "@/lib/utils";
import type { CaseDepartmentTagsProps } from "@/types/site";

const tag = "inline-flex h-8 items-center rounded-full px-3.5 text-[14.5px] leading-none font-medium text-fg-2 shadow-[inset_0_0_0_1px_var(--line-2)]";

/** The departments a case study involved, as outlined pills; each links to its service page when there is one. */
export function CaseDepartmentTags({ departments, className }: CaseDepartmentTagsProps) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Departments">
      {departments.map((d) => (
        <li key={d.label}>
          {d.href ? (
            <Link
              href={d.href}
              className={cn(tag, "transition-[background-color,color,box-shadow] duration-300 hover:bg-accent hover:text-accent-ink hover:shadow-none")}
            >
              {d.label}
            </Link>
          ) : (
            <span className={tag}>{d.label}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
