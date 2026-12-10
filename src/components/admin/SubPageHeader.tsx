import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { SubPageHeaderProps } from "@/types/admin";

/** A back link and a second-level heading, for pages under a section header such as the SEO Hub. */
export function SubPageHeader({ title, back, description, actions }: SubPageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <Link
          href={back.href}
          className="-ml-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[13px] font-medium text-ink-500 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          {back.label}
        </Link>
        <h2 className="mt-1 truncate text-xl font-semibold text-ink-950">{title}</h2>
        {description ? <div className="mt-1 text-sm text-ink-500">{description}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
