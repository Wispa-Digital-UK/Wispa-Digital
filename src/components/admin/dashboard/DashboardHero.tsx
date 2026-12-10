import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { LiveClock } from "@/components/admin/shell/LiveClock";
import type { DashboardHeroProps } from "@/types/admin";

const ARCS = [
  { r: 84, share: 0.72, color: "#5ce3df" },
  { r: 62, share: 0.6, color: "#ffb347" },
  { r: 40, share: 0.78, color: "rgb(255 255 255 / 0.75)" },
];

/** The dashboard's welcome card: who is signed in, the time, what is waiting, and the next steps for their role. */
export function DashboardHero({ name, summary, chips, actions }: DashboardHeroProps) {
  const [primary, ...secondary] = actions;
  return (
    <section
      aria-labelledby="dashboard-title"
      className="bg-hero relative isolate flex h-full flex-col overflow-hidden rounded-panel p-7 text-white shadow-[0_30px_60px_-30px_rgb(4_7_12/0.85)] sm:p-8"
    >
      {/* Soft rings in the corner, and three open arcs on the right as a quiet illustration. */}
      <span className="absolute -top-24 -right-20 -z-10 size-72 rounded-full border border-white/10" aria-hidden="true" />
      <span className="absolute -top-10 -right-6 -z-10 size-44 rounded-full border border-white/10" aria-hidden="true" />
      <svg viewBox="0 0 200 200" className="absolute right-8 bottom-8 -z-10 hidden size-40 -rotate-90 sm:block" aria-hidden="true">
        {ARCS.map(({ r, share, color }) => (
          <circle
            key={r}
            cx={100}
            cy={100}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={13}
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * r * share} ${2 * Math.PI * r}`}
          />
        ))}
        <circle cx={100} cy={100} r={22} fill="rgb(255 255 255 / 0.1)" />
      </svg>

      <span className="inline-flex h-8 items-center gap-2 self-start rounded-full bg-white/[0.08] px-3 ring-1 ring-white/15 ring-inset backdrop-blur">
        <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
        <LiveClock tone="dark" className="min-w-0" />
      </span>
      <h1 id="dashboard-title" className="mt-5 text-[28px] leading-tight tracking-[-0.02em] text-white sm:text-[32px]">
        Good to see you, {name}
      </h1>
      <p className="mt-2 max-w-md text-sm text-white/70">{summary}</p>

      <ul className="mt-6 flex max-w-[22rem] flex-wrap gap-2.5">
        {chips.map(({ label, icon: Icon }) => (
          <li
            key={label}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.08] px-4 text-[13px] text-white/90 ring-1 ring-white/15 ring-inset backdrop-blur"
          >
            <Icon className="size-4 text-accent-400" aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap gap-3 pt-8">
        {primary ? (
          <Link
            href={primary.href}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-card px-5 text-sm font-semibold text-ink-950 shadow-[0_10px_24px_-12px_rgb(0_0_0/0.5)] transition-transform duration-200 hover:-translate-y-0.5"
          >
            {primary.icon ? <primary.icon className="size-4 text-accent-700" aria-hidden="true" /> : null} {primary.label}
          </Link>
        ) : null}
        {secondary.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors duration-200 ring-inset hover:bg-white/10"
          >
            {action.label} <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
