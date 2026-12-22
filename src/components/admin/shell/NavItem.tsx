import { Pin, PinOff } from "lucide-react";
import Link from "next/link";
import { adminIcons } from "@/components/admin/admin-icons";
import { cn } from "@/lib/utils";
import type { NavItemProps } from "@/types/admin";

/**
 * One sidebar link. The open page is a glowing teal pill with a bar at the sidebar's edge; on the icon rail the label
 * shows as a tooltip. A count of what is waiting shows as a pill, or as a dot on the icon rail. Hovering the link
 * (or tabbing to it) swaps the count for a button that pins it to the top of the sidebar, or unpins it.
 */
export function NavItem({ item, active, count, pinned, onPin, onNavigate, onTip, onTipEnd }: NavItemProps) {
  const Icon = adminIcons[item.icon];
  const PinIcon = pinned ? PinOff : Pin;
  return (
    <li className="group/nav relative">
      {active ? (
        <span
          className="absolute top-1/2 -left-3 h-5 w-1 -translate-y-1/2 rounded-r-full bg-teal-300 shadow-[0_0_12px_rgb(45_212_191/0.8)]"
          aria-hidden="true"
        />
      ) : null}
      <Link
        href={item.href}
        onClick={onNavigate}
        onPointerEnter={(event) => onTip(event.currentTarget, item.label)}
        onPointerLeave={onTipEnd}
        onFocus={(event) => onTip(event.currentTarget, item.label)}
        onBlur={onTipEnd}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex h-10 items-center gap-3 rounded-xl border pr-10 pl-3 text-[13.5px] font-medium transition-[color,background-color,border-color] duration-200 ease-out",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300",
          "collapsed:mx-auto collapsed:size-11 collapsed:justify-center collapsed:px-0",
          active
            ? "border-white/20 bg-linear-to-r from-teal-400 to-cyan-400 font-semibold text-on-accent shadow-[0_0_20px_rgba(45,212,191,0.35)]"
            : "border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.04] hover:text-slate-100",
        )}
      >
        <span className="relative shrink-0">
          <Icon
            className={cn("size-[18px] transition-colors duration-200", active ? "text-on-accent" : "text-slate-500 group-hover:text-teal-300")}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {count ? (
            <span className="absolute -top-1 -right-1 hidden size-2 rounded-full bg-teal-300 shadow-[0_0_8px_rgb(45_212_191/0.9)] collapsed:block" aria-hidden="true" />
          ) : null}
        </span>
        <span className="truncate collapsed:sr-only">{item.label}</span>
        {count ? (
          <span
            className={cn(
              "absolute top-1/2 right-2.5 grid h-5 min-w-5 -translate-y-1/2 place-items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums transition-opacity duration-150 group-focus-within/nav:opacity-0 group-hover/nav:opacity-0 collapsed:sr-only",
              active ? "bg-night/15 text-on-accent" : "bg-teal-400/15 text-teal-300 ring-1 ring-teal-300/25 ring-inset",
            )}
          >
            {count > 99 ? "99+" : count}
            <span className="sr-only"> waiting</span>
          </span>
        ) : null}
      </Link>
      <button
        type="button"
        onClick={onPin}
        aria-pressed={pinned}
        aria-label={pinned ? `Unpin ${item.label}` : `Pin ${item.label} to the top`}
        title={pinned ? "Unpin" : "Pin to the top"}
        className={cn(
          "absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-lg opacity-0 transition-[opacity,color,background-color] duration-150",
          // Hidden pins take no taps, so on a phone a tap at the row's end opens the link instead of pinning it.
          "pointer-events-none group-focus-within/nav:pointer-events-auto group-focus-within/nav:opacity-100 group-hover/nav:pointer-events-auto group-hover/nav:opacity-100 focus-visible:outline-2 focus-visible:outline-teal-300 collapsed:hidden",
          active ? "text-on-accent/70 hover:bg-night/10 hover:text-on-accent" : "text-slate-500 hover:bg-white/[0.06] hover:text-teal-300",
        )}
      >
        <PinIcon className="size-3.5" strokeWidth={2} aria-hidden="true" />
      </button>
    </li>
  );
}
