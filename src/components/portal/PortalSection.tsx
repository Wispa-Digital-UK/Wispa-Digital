import { iconTileTones } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { PortalSectionProps } from "@/types/portal";

/** A titled part of a portal page: an icon in a tinted tile, the title with its count, a line about it, then its content. */
export function PortalSection({ id, icon: Icon, tone = "accent", title, description, count, children }: PortalSectionProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-24 space-y-4">
      <div className="flex items-start gap-3">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset", iconTileTones[tone])} aria-hidden="true">
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <h2 id={headingId} className="flex flex-wrap items-center gap-2 font-display text-lg leading-7 font-semibold text-ink-950">
            {title}
            {count !== undefined ? <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-600 tabular-nums">{count}</span> : null}
          </h2>
          {description ? <p className="text-[13px] leading-5 text-ink-500">{description}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}
