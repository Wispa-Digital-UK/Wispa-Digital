import { ArrowDown, BadgeCheck, Eye, Hammer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeliverableSummaryProps } from "@/types/portal";

/**
 * The Deliverables banner's three counts, glass tiles on the dark hero: waiting for review, in the works, approved.
 * Each jumps to its part of the page; work waiting for this person pulses.
 */
export function DeliverableSummary({ waiting, working, approved, canApprove }: DeliverableSummaryProps) {
  const tiles = [
    { id: "review", icon: Eye, count: waiting, label: canApprove ? "Waiting for your review" : "Ready for review", tone: "bg-teal-400/15 text-teal-300 ring-teal-400/30" },
    { id: "in-the-works", icon: Hammer, count: working, label: "In the works", tone: "bg-amber-400/15 text-amber-300 ring-amber-400/30" },
    { id: "approved", icon: BadgeCheck, count: approved, label: "Approved", tone: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/30" },
  ];
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {tiles.map(({ id, icon: Icon, count, label, tone }) => {
        const body = (
          <>
            <span className={cn("relative grid size-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset", tone)} aria-hidden="true">
              <Icon className="size-5" strokeWidth={1.75} />
              {id === "review" && count && canApprove ? (
                <span className="absolute -top-1 -right-1 flex size-3">
                  <span className="absolute inset-0 rounded-full bg-teal-300 opacity-75 motion-safe:animate-ping" />
                  <span className="relative size-3 rounded-full bg-teal-300 ring-2 ring-[#061118]" />
                </span>
              ) : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-2xl leading-7 font-semibold text-white tabular-nums">{count}</span>
              <span className="block truncate text-[13px] text-slate-300">{label}</span>
            </span>
          </>
        );
        return (
          <li key={id}>
            {count ? (
              <a
                href={`#${id}`}
                className="group flex items-center gap-3.5 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 backdrop-blur transition ring-inset hover:bg-white/[0.08] hover:ring-white/20"
              >
                {body}
                <ArrowDown className="size-4 text-slate-400 transition-transform group-hover:translate-y-0.5 group-hover:text-white" aria-hidden="true" />
              </a>
            ) : (
              <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.02] p-4 opacity-60 ring-1 ring-white/[0.06] ring-inset">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
