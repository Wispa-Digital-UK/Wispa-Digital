import { EyeOff } from "lucide-react";
import { siteUrl } from "@/config/site";
import { cn } from "@/lib/utils";
import type { PageThumbnailProps } from "@/types/admin";

const SHOWN = 6;

/**
 * A miniature of the live page: browser chrome, then its sections top to bottom in their real order and
 * tone (dark or light band). Hidden sections stay in place, faded and struck through, as in the editor.
 */
export function PageThumbnail({ path, sections }: PageThumbnailProps) {
  const host = new URL(siteUrl).host;
  const [first, ...rest] = sections;
  const more = rest.length - (SHOWN - 1);

  return (
    <div className="relative flex h-64 flex-col overflow-hidden bg-night p-3 pb-0" aria-hidden="true">
      <div className="flex items-center gap-2 px-1 pb-2.5">
        <span className="flex gap-1">
          <span className="size-2 rounded-full bg-white/15" />
          <span className="size-2 rounded-full bg-white/15" />
          <span className="size-2 rounded-full bg-white/15" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded-full bg-white/[0.06] px-2.5 py-0.5 text-center font-mono text-[10px] text-white/45">
          {host}
          {path === "/" ? "" : path}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1 overflow-hidden rounded-t-xl bg-[#070c14] p-1.5 ring-1 ring-white/[0.06]">
        {first ? (
          <div
            className={cn(
              "relative shrink-0 overflow-hidden rounded-lg bg-[radial-gradient(70%_120%_at_85%_20%,rgb(92_227_223/0.22),transparent_70%)] px-3 py-3",
              first.hidden && "opacity-35",
            )}
          >
            <span className="block h-1.5 w-1/2 rounded-full bg-white/70" />
            <span className="mt-1.5 block h-1.5 w-1/3 rounded-full bg-accent-400" />
            <span className="mt-2.5 block text-[9px] font-medium tracking-[0.12em] text-white/40 uppercase">{first.label}</span>
          </div>
        ) : null}
        {rest.slice(0, SHOWN - 1).map((section) => (
          <div
            key={section.id}
            className={cn(
              "flex h-6 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[9.5px] font-medium",
              section.tone === "light" ? "bg-[#eef3f3] text-[#34424c]" : "bg-white/[0.05] text-white/55 ring-1 ring-white/[0.05] ring-inset",
              section.hidden && "line-through opacity-35",
            )}
          >
            <span className={cn("h-1 w-3 rounded-full", section.tone === "light" ? "bg-[#087c82]/50" : "bg-accent-400/50")} />
            <span className="truncate">{section.label}</span>
            {section.hidden ? <EyeOff className="ml-auto size-2.5 shrink-0" /> : null}
          </div>
        ))}
      </div>
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-linear-to-t from-night to-transparent" />
      {more > 0 ? (
        <span className="absolute right-5 bottom-2.5 rounded-full bg-night/90 px-2 py-0.5 text-[10px] font-medium text-white/80 ring-1 ring-white/15">
          +{more} more
        </span>
      ) : null}
    </div>
  );
}
