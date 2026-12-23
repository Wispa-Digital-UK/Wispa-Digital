import { initials } from "@/lib/text";
import type { TeamAvatarsProps } from "@/types/portal";

/** The team's initials as a row of overlapping faces, the rest counted as "+N"; their names are read out and shown on hover. */
export function TeamAvatars({ names, max = 4 }: TeamAvatarsProps) {
  if (!names.length) return <p className="text-xs text-ink-500">Team to be confirmed</p>;
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <div className="flex items-center -space-x-2" title={names.join(", ")}>
      <span className="sr-only">Team: {names.join(", ")}</span>
      {shown.map((name, index) => (
        <span
          key={`${name}-${index}`}
          className="grid size-8 place-items-center rounded-full bg-linear-to-br from-accent-400 to-sun-400 text-[11px] font-semibold text-on-accent ring-2 ring-card"
          aria-hidden="true"
        >
          {initials(name) || "W"}
        </span>
      ))}
      {rest > 0 ? (
        <span className="grid size-8 place-items-center rounded-full bg-ink-100 text-[11px] font-semibold text-ink-700 ring-2 ring-card" aria-hidden="true">
          +{rest}
        </span>
      ) : null}
    </div>
  );
}
