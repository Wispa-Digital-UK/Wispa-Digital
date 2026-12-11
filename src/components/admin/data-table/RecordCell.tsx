"use client";

import Link from "next/link";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { cn } from "@/lib/utils";
import type { RecordCellProps } from "@/types/admin";

/** A row's lead cell: thumbnail or initials, the record's name (linking to it) and a muted line under it. */
export function RecordCell({ title, href, subtitle, image, fallback, shape = "square", emphasis = false, mono = false, scroll }: RecordCellProps) {
  const radius = shape === "circle" ? "rounded-full" : "rounded-xl";
  const titleClass = cn("text-sm leading-5 text-ink-950", emphasis ? "font-semibold" : "font-medium");

  return (
    <div className="flex min-w-0 items-center gap-3">
      {image ? (
        <MediaThumb src={image} alt="" sizes="44px" className={cn("size-11 shrink-0 shadow-xs", radius)} />
      ) : fallback !== undefined ? (
        <span
          aria-hidden="true"
          className={cn(
            "grid size-11 shrink-0 place-items-center bg-linear-to-br from-accent-100 to-accent-50 font-display text-sm font-semibold text-accent-800 ring-1 ring-accent-500/20 ring-inset",
            radius,
          )}
        >
          {fallback || "?"}
        </span>
      ) : null}
      <div className="min-w-0 max-w-md">
        {href ? (
          <Link href={href} scroll={scroll} className={cn(titleClass, "transition-colors duration-150 hover:text-accent-700 hover:underline hover:decoration-accent-500/40 hover:underline-offset-4")}>
            {title}
          </Link>
        ) : (
          <p className={titleClass}>{title}</p>
        )}
        {subtitle ? <p className={cn("mt-1 truncate text-xs text-ink-500", mono && "font-mono text-[11px] text-ink-400")}>{subtitle}</p> : null}
      </div>
    </div>
  );
}
