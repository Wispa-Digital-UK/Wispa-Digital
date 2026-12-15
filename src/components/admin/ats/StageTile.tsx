import Link from "next/link";
import { cn } from "@/lib/utils";
import type { StageTileProps } from "@/types/admin";

/** One stage filter above the board: its name, its count in large type and a meter. The active one glows teal. */
export function StageTile({ href, label, count, active, marker, aside, children }: StageTileProps) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex min-w-0 flex-col rounded-2xl border p-4 transition-[translate,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5",
        active
          ? "border-teal-400/60 bg-linear-to-br from-teal-400/15 via-cyan-400/[0.05] to-card shadow-[0_18px_44px_-24px_rgb(45_212_191/0.8)]"
          : "border-ink-950/[0.07] bg-card hover:border-ink-950/15 hover:shadow-[0_14px_34px_-24px_rgb(0_0_0/0.5)]",
      )}
    >
      <span className="flex items-center gap-2 text-[13px] font-medium text-ink-700">
        {marker}
        <span className="truncate">{label}</span>
        {aside ? <span className="ml-auto text-[11px] font-normal text-ink-400 tabular-nums">{aside}</span> : null}
      </span>
      <span className="mt-3 font-display text-[28px] leading-none font-semibold tracking-tight text-ink-950 tabular-nums">{count}</span>
      <span className="mt-4 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-ink-950/[0.06]" aria-hidden="true">
        {children}
      </span>
    </Link>
  );
}
