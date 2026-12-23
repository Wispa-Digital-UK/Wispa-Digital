import { cn } from "@/lib/utils";
import type { SeatMeterProps } from "@/types/portal";

/**
 * The portal's places as a row of blocks on the dark hero: teal for people who can sign in, amber for requests
 * waiting for the team, faint for places still free, with the count and a key.
 */
export function SeatMeter({ members, waiting, limit }: SeatMeterProps) {
  const used = members + waiting;
  const free = Math.max(limit - used, 0);
  const blocks = Array.from({ length: Math.max(limit, used) }, (_, index) => (index < members ? "member" : index < used ? "waiting" : "free"));
  return (
    <div className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 ring-inset sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-slate-300">
          <span className="mr-1 font-display text-3xl font-semibold text-white tabular-nums">{used}</span> of {limit} places used
        </p>
        <p className={cn("text-[13px] font-semibold", free ? "text-teal-200" : "text-amber-300")}>
          {free ? `${free} ${free === 1 ? "place" : "places"} left` : "Every place is taken"}
        </p>
      </div>
      <div className="mt-3 flex gap-1.5" role="img" aria-label={`${members} with access, ${waiting} waiting for approval, ${free} free`}>
        {blocks.map((kind, index) => (
          <span
            key={index}
            className={cn(
              "h-3 flex-1 rounded-full",
              kind === "member" && "bg-linear-to-r from-teal-300 to-teal-400 shadow-[0_0_12px_rgb(92_227_223/0.45)]",
              kind === "waiting" && "bg-[repeating-linear-gradient(135deg,rgb(251_191_36/0.85)_0_6px,rgb(251_191_36/0.45)_6px_12px)]",
              kind === "free" && "bg-white/10",
            )}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-300">
        <li className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-teal-300" aria-hidden="true" /> {members} with access
        </li>
        {waiting ? (
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-amber-400" aria-hidden="true" /> {waiting} waiting for approval
          </li>
        ) : null}
        <li className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-white/25" aria-hidden="true" /> {free} free
        </li>
      </ul>
    </div>
  );
}
