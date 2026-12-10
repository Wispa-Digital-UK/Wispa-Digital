import { cn } from "@/lib/utils";
import type { CardHeaderProps } from "@/types/ui";

export function CardHeader({ title, description, actions, className }: CardHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] leading-6 font-semibold text-ink-950">{title}</h2>
        {description ? <p className="mt-0.5 text-[13px] leading-5 text-ink-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
