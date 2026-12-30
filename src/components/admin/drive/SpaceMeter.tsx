import { SPACE_FULL, SPACE_WARN } from "@/config/drive";
import { cn, formatBytes } from "@/lib/utils";
import type { SpaceMeterProps } from "@/types/drive";

/** How much space is used and left, as words and a bar. The words say it all, so the colour is only extra. */
export function SpaceMeter({ label, used, limit, percent }: SpaceMeterProps) {
  if (used === null) return <p className="text-[13px] text-ink-500">Space not known yet</p>;
  const left = limit === null ? "no limit" : `${formatBytes(Math.max(0, limit - used))} left`;
  return (
    <div className="grid gap-1.5">
      <p className="flex flex-wrap justify-between gap-x-4 text-[13px] text-ink-600 tabular-nums">
        <span>
          {formatBytes(used)}
          {limit === null ? "" : ` of ${formatBytes(limit)}`} used, {left}
        </span>
        {percent === null ? null : <span>{percent}%</span>}
      </p>
      {percent === null ? null : (
        <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1.5 overflow-hidden rounded-full bg-ink-100">
          <div
            className={cn("h-full rounded-full", percent >= SPACE_FULL ? "bg-danger-500" : percent >= SPACE_WARN ? "bg-warning-500" : "bg-accent-500")}
            style={{ width: `${Math.max(percent, 1)}%` }}
          />
        </div>
      )}
    </div>
  );
}
