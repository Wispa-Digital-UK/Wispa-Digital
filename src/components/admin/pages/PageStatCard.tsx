import { tones } from "@/components/admin/dashboard/tones";
import { cn } from "@/lib/utils";
import type { PageStatCardProps } from "@/types/admin";

/** One figure in the Pages summary, e.g. "Sections live: 40". Renders a list item: place it in a <ul>. */
export function PageStatCard({ label, value, icon: Icon, tone, note }: PageStatCardProps) {
  return (
    <li className="flex items-center gap-3.5 rounded-2xl bg-ink-50/60 p-4 ring-1 ring-line ring-inset">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tones[tone].icon)} aria-hidden="true">
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] text-ink-500">{label}</span>
        <span className="block truncate font-display text-xl font-semibold text-ink-950 tabular-nums">{value}</span>
        {note ? <span className="block truncate text-xs text-ink-500">{note}</span> : null}
      </span>
    </li>
  );
}
