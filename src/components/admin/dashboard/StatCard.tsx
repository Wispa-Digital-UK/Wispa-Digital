import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { StatCardProps } from "@/types/admin";
import { Sparkline } from "./Sparkline";
import { tones } from "./tones";

/** Dashboard metric tile with its two-week trend; links to the matching list. */
export function StatCard({ label, value, href, icon: Icon, tone, trend, footer, suffix, display, note, attention = false }: StatCardProps) {
  const t = tones[tone];
  return (
    <Link
      href={href}
      className="group relative flex h-full flex-col overflow-hidden rounded-card bg-card p-5 shadow-soft ring-1 ring-line transition-[translate,box-shadow] duration-200 ring-inset hover:-translate-y-0.5 hover:shadow-raised"
    >
      <span className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t to-transparent", t.wash)} aria-hidden="true" />
      <div className="relative flex items-center gap-3">
        <span className={cn("grid size-10 place-items-center rounded-xl", t.icon)} aria-hidden="true">
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <p className="flex-1 text-[13px] font-medium text-ink-600">{label}</p>
        {attention ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sun-50 px-2 py-0.5 text-[11px] font-semibold text-sun-700 ring-1 ring-sun-100 ring-inset">
            <span className="size-1.5 animate-pulse rounded-full bg-sun-500" aria-hidden="true" />
            Waiting
          </span>
        ) : (
          <ArrowUpRight
            className="size-4 text-ink-300 transition-[color,translate] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink-600"
            aria-hidden="true"
          />
        )}
      </div>
      <p className="relative mt-5 font-display text-[34px] leading-none font-semibold tracking-tight text-ink-950">
        {display ?? value.toLocaleString("en-GB")}
        {suffix ? <span className="ml-0.5 text-base font-medium text-ink-400">{suffix}</span> : null}
      </p>
      {note ? <p className="relative mt-2 text-xs text-ink-500">{note}</p> : null}
      <div className="relative mt-auto pt-4">{footer ?? (trend ? <Sparkline values={trend} color={t.color} /> : null)}</div>
    </Link>
  );
}
