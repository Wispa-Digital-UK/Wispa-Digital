import { Check, CircleHelp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SkillChipsProps } from "@/types/screening";

/** Skills the CV shows, or doesn't. Nothing when there are none. */
export function SkillChips({ label, items, tone, limit = items.length }: SkillChipsProps) {
  if (items.length === 0) return null;
  const Icon = tone === "matched" ? Check : CircleHelp;
  const more = items.length - limit;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-0.5 text-xs text-ink-500">{label}</span>
      {items.slice(0, limit).map((item) => (
        <span
          key={item}
          title={item}
          className={cn(
            "inline-flex h-6 max-w-56 items-center gap-1 rounded-full px-2 text-xs font-medium ring-1 ring-inset [&_svg]:size-3 [&_svg]:shrink-0",
            tone === "matched" ? "bg-cyan-400/10 text-cyan-700 ring-cyan-400/25 dark:text-cyan-300" : "bg-ink-950/[0.03] text-ink-600 ring-ink-950/10",
          )}
        >
          <Icon aria-hidden="true" />
          <span className="truncate">{item}</span>
        </span>
      ))}
      {more > 0 ? <span className="text-xs text-ink-500">+{more} more</span> : null}
    </div>
  );
}
