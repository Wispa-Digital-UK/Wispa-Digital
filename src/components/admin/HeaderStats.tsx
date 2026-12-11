import { Badge } from "@/components/ui/Badge";
import type { HeaderStatsProps } from "@/types/admin";

/** A page's counts at a glance, under its header: "4 total", "3 published"… */
export function HeaderStats({ stats }: HeaderStatsProps) {
  return (
    <ul className="mt-4 flex flex-wrap items-center gap-2">
      {stats.map((stat) => (
        <li key={stat.label}>
          <Badge tone={stat.tone} dot className="h-7 gap-2 px-3 text-[13px]">
            <span className="font-semibold tabular-nums">{stat.value}</span>
            <span className="opacity-80">{stat.label}</span>
          </Badge>
        </li>
      ))}
    </ul>
  );
}
