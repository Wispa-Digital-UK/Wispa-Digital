import { iconTileTones } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { PortalCardHeaderProps } from "@/types/portal";

/** A portal card's heading: an icon in a tinted tile beside the title and a line about it, with buttons on the right. */
export function PortalCardHeader({ icon: Icon, tone = "accent", title, description, actions }: PortalCardHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset", iconTileTones[tone])} aria-hidden="true">
          <Icon className="size-[18px]" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] leading-6 font-semibold text-ink-950">{title}</h2>
          {description ? <p className="mt-0.5 text-[13px] leading-5 text-ink-500">{description}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
