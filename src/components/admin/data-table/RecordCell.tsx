"use client";

import Link from "next/link";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { cn } from "@/lib/utils";
import type { RecordCellProps } from "@/types/admin";

/** A row's lead cell: thumbnail or initials, the record's name (linking to it) and a muted line under it. */
export function RecordCell({ title, href, subtitle, image, fallback, shape = "square", emphasis = false, mono = false, scroll }: RecordCellProps) {
  const radius = shape === "circle" ? "rounded-full" : "rounded-lg";
  const titleClass = cn("text-sm leading-5 text-ink-950", emphasis ? "font-semibold" : "font-medium");

  return (
    <div className="flex min-w-0 items-center gap-3">
      {image ? (
        <MediaThumb src={image} alt="" sizes="40px" className={cn("size-10 shrink-0", radius)} />
      ) : fallback !== undefined ? (
        <span
          aria-hidden="true"
          className={cn("grid size-10 shrink-0 place-items-center bg-accent-50 text-xs font-semibold text-accent-800 ring-1 ring-accent-100 ring-inset", radius)}
        >
          {fallback || "?"}
        </span>
      ) : null}
      <div className="min-w-0 max-w-md">
        {href ? (
          <Link href={href} scroll={scroll} className={cn(titleClass, "transition-colors duration-150 hover:text-accent-700")}>
            {title}
          </Link>
        ) : (
          <p className={titleClass}>{title}</p>
        )}
        {subtitle ? <p className={cn("mt-0.5 truncate text-xs text-ink-500", mono && "font-mono")}>{subtitle}</p> : null}
      </div>
    </div>
  );
}
