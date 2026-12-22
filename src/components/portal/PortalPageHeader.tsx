import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { PortalPageHeaderProps } from "@/types/portal";

/** A portal page's heading: an optional way back, the title with a badge, a line about it and its buttons. */
export function PortalPageHeader({ title, description, back, badge, actions }: PortalPageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back ? (
          <Link href={back.href} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-950">
            <ArrowLeft className="size-4" aria-hidden="true" /> {back.label}
          </Link>
        ) : null}
        <div className={cn("flex flex-wrap items-center gap-3", back && "mt-3")}>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-ink-950">{title}</h1>
          {badge}
        </div>
        {description ? <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
