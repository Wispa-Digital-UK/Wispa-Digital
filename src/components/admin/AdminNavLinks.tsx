"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { adminIcons } from "@/components/admin/admin-icons";
import { isNavItemActive } from "@/lib/admin-nav";
import { cn } from "@/lib/utils";
import type { AdminNavLinksProps, NavTip } from "@/types/admin";

export function AdminNavLinks({ groups, onNavigate }: AdminNavLinksProps) {
  const pathname = usePathname();
  // The icon rail's label tooltip. Fixed, so the nav's scroll container doesn't clip it; CSS shows it only when collapsed.
  const [tip, setTip] = useState<NavTip | null>(null);
  const showTip = (link: HTMLElement, label: string) => {
    const box = link.getBoundingClientRect();
    setTip({ label, top: box.top + box.height / 2, left: box.right + 14 });
  };
  const hideTip = () => setTip(null);

  return (
    <nav aria-label="Admin" className="space-y-6 collapsed:space-y-3">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-[11px] font-semibold tracking-[0.12em] text-ink-400 uppercase collapsed:sr-only">{group.label}</p>
          <span className="mx-auto hidden h-px w-6 bg-white/10 collapsed:block" aria-hidden="true" />
          <ul className="mt-2 space-y-0.5 collapsed:space-y-1">
            {group.items.map((item) => {
              const Icon = adminIcons[item.icon];
              const active = isNavItemActive(pathname, item.href);
              return (
                <li key={item.href} className="flex pr-4 collapsed:pr-0">
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    onPointerEnter={(event) => showTip(event.currentTarget, item.label)}
                    onPointerLeave={hideTip}
                    onFocus={(event) => showTip(event.currentTarget, item.label)}
                    onBlur={hideTip}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full px-4 text-[13.5px] font-medium transition-[background-color,color,box-shadow] duration-200",
                      "collapsed:mx-auto collapsed:size-11 collapsed:flex-none collapsed:justify-center collapsed:px-0",
                      "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent-400",
                      active
                        ? "bg-linear-to-r from-accent-300 to-accent-400 font-semibold text-on-accent shadow-glow ring-1 ring-white/25 ring-inset"
                        : "text-ink-300 hover:bg-white/[0.06] hover:text-white",
                    )}
                  >
                    <Icon
                      className={cn("size-[18px] shrink-0 transition-colors duration-200", active ? "text-on-accent" : "text-ink-400 group-hover:text-ink-200")}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="truncate collapsed:sr-only">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {tip ? (
        <span
          aria-hidden="true"
          style={{ top: tip.top, left: tip.left }}
          className="pointer-events-none fixed z-50 hidden -translate-y-1/2 animate-fade-in rounded-lg bg-ink-950 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white shadow-lift collapsed:block"
        >
          {tip.label}
        </span>
      ) : null}
    </nav>
  );
}
