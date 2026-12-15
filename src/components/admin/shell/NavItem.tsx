import Link from "next/link";
import { adminIcons } from "@/components/admin/admin-icons";
import { cn } from "@/lib/utils";
import type { NavItemProps } from "@/types/admin";

/** One sidebar link. The open page is a glowing teal pill with a bar at the sidebar's edge; on the icon rail the label shows as a tooltip. */
export function NavItem({ item, active, onNavigate, onTip, onTipEnd }: NavItemProps) {
  const Icon = adminIcons[item.icon];
  return (
    <li className="relative">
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
          "group flex h-10 items-center gap-3 rounded-xl border px-3 text-[13.5px] font-medium transition-[color,background-color,border-color] duration-200 ease-out",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300",
          "collapsed:mx-auto collapsed:size-11 collapsed:justify-center collapsed:px-0",
          active
            ? "border-white/20 bg-linear-to-r from-teal-400 to-cyan-400 font-semibold text-on-accent shadow-[0_0_20px_rgba(45,212,191,0.35)]"
            : "border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.04] hover:text-slate-100",
        )}
      >
        <Icon
          className={cn("size-[18px] shrink-0 transition-colors duration-200", active ? "text-on-accent" : "text-slate-500 group-hover:text-teal-300")}
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span className="truncate collapsed:sr-only">{item.label}</span>
      </Link>
    </li>
  );
}
