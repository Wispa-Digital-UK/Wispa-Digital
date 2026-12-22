"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { portalNav } from "@/config/portal";
import { cn } from "@/lib/utils";
import type { PortalNavProps } from "@/types/portal";

/** The portal's tabs: a column in the sidebar, or a scrolling row under the top bar on small screens. */
export function PortalNav({ layout, permissions }: PortalNavProps) {
  const pathname = usePathname();
  const items = portalNav.filter((item) => !item.permission || !permissions || permissions.includes(item.permission));
  const isActive = (href: string) => (href === "/portal" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  if (layout === "tabs") {
    return (
      <nav aria-label="Portal" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-8 sm:px-8">
        <ul className="flex gap-1.5 pb-1">
          {items.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
                    active ? "border-accent-400/40 bg-accent-400/15 text-accent-700" : "border-line bg-card text-ink-600 hover:text-ink-950",
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Portal" className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="space-y-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href} className="relative">
              {active ? (
                <span
                  className="absolute top-1/2 -left-3 h-5 w-1 -translate-y-1/2 rounded-r-full bg-teal-300 shadow-[0_0_12px_rgb(45_212_191/0.8)]"
                  aria-hidden="true"
                />
              ) : null}
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex h-10 items-center gap-3 rounded-xl border px-3 text-[13.5px] font-medium transition-[color,background-color,border-color] duration-200",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300",
                  active
                    ? "border-white/20 bg-linear-to-r from-teal-400 to-cyan-400 font-semibold text-on-accent shadow-[0_0_20px_rgba(45,212,191,0.35)]"
                    : "border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.04] hover:text-slate-100",
                )}
              >
                <Icon
                  className={cn("size-[18px] shrink-0", active ? "text-on-accent" : "text-slate-500 group-hover:text-teal-300")}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
