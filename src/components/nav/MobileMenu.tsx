"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Arrow, Chevron } from "@/components/icons";
import { ButtonLink } from "@/components/site/ButtonLink";
import { nav, serviceMenu } from "@/lib/content";
import { servicePath } from "@/lib/content-paths";
import { isActivePath } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { MobileMenuProps } from "@/types/site";

const item =
  "translate-y-8 border-b border-line opacity-0 [transition:translate_0.8s_var(--ease-out-expo),opacity_0.6s] group-data-open/nav:translate-y-0 group-data-open/nav:opacity-100";

/** The full-screen menu below the nav bar on small screens. It scrolls when it is taller than the screen; Services opens its list in place. */
export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const pathname = usePathname();
  const [services, setServices] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setServices(false);
  }
  const delay = (i: number) => ({ transitionDelay: open ? `${0.08 + i * 0.05}s` : "0s" });

  return (
    <div
      id="menu"
      aria-hidden={!open}
      inert={!open}
      data-lenis-prevent
      className="fixed inset-0 -z-1 overflow-y-auto overscroll-contain bg-canvas text-fg [clip-path:inset(0_0_100%_0)] transition-[clip-path] duration-900 ease-out-expo group-data-open/nav:[clip-path:inset(0_0_0_0)] lg:hidden"
    >
      <nav className="wrap flex min-h-full flex-col pt-28 pb-10" aria-label="Mobile">
        <ul>
          {nav.map((n, i) => {
            const isServices = n.href === "/services";
            return (
              <li key={n.href} style={delay(i)} className={item}>
                <div className="flex items-center gap-4">
                  <Link
                    href={n.href}
                    onClick={onClose}
                    aria-current={isActivePath(pathname, n.href) ? "page" : undefined}
                    className="flex flex-1 items-baseline gap-4 py-3.5 font-display text-[clamp(30px,8.5vw,48px)] leading-none font-bold tracking-[-0.04em] transition-colors duration-300 aria-[current=page]:text-accent"
                  >
                    <small className="w-5 font-sans text-xs leading-none font-semibold tracking-[0.1em] text-accent">0{i + 1}</small>
                    {n.label}
                  </Link>
                  {isServices ? (
                    <button
                      type="button"
                      onClick={() => setServices((value) => !value)}
                      aria-expanded={services}
                      aria-controls="mobile-services"
                      aria-label={services ? "Hide services" : "Show services"}
                      className={cn(
                        "grid size-11 shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] transition-[background-color,color] duration-300",
                        services && "bg-accent text-accent-ink shadow-none",
                      )}
                    >
                      <Chevron className={cn("size-4 transition-[rotate] duration-500 ease-out-expo", services && "rotate-180")} />
                    </button>
                  ) : null}
                </div>
                {isServices ? (
                  <div
                    id="mobile-services"
                    inert={!services}
                    className={cn("grid grid-cols-1 grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-out-expo", services && "grid-rows-[1fr]")}
                  >
                    <div className="overflow-hidden">
                      <ul className="grid grid-cols-1 gap-2 pb-5">
                        {serviceMenu.map((service, index) => (
                          <li key={service.slug}>
                            <Link
                              href={servicePath(service.slug)}
                              onClick={onClose}
                              className={cn(
                                "group/item flex items-center gap-3.5 rounded-2xl border border-line bg-surface/70 px-4 py-3.5 transition-[border-color,background-color] duration-300 hover:border-line-2 hover:bg-surface-2",
                                service.speciality && "border-accent/25 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_10%,var(--surface)),var(--surface)_70%)]",
                              )}
                            >
                              <span className="w-5 text-[11px] leading-none font-semibold tracking-[0.12em] text-accent">{String(index + 1).padStart(2, "0")}</span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-2 font-display text-lg leading-tight font-bold tracking-[-0.02em]">
                                  {service.title}
                                  {service.speciality ? (
                                    <span className="rounded-full border border-accent/30 px-2 py-0.5 font-sans text-[10px] leading-none font-semibold tracking-[0.14em] text-accent uppercase">
                                      Speciality
                                    </span>
                                  ) : null}
                                </span>
                                <span className="mt-0.5 block text-[13px] leading-snug text-muted">{service.text}</span>
                              </span>
                              <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line-2 text-fg-2 transition-colors duration-300 group-hover/item:border-accent group-hover/item:bg-accent group-hover/item:text-accent-ink [&_svg]:size-2.5">
                                <Arrow />
                              </span>
                            </Link>
                          </li>
                        ))}
                        <li>
                          <Link
                            href="/services"
                            onClick={onClose}
                            className="inline-flex items-center gap-2 px-1 pt-2 text-sm font-semibold text-accent [&_svg]:size-3"
                          >
                            All services <Arrow dir="e" />
                          </Link>
                        </li>
                      </ul>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
        <div style={delay(nav.length)} className="translate-y-8 pt-8 opacity-0 [transition:translate_0.8s_var(--ease-out-expo),opacity_0.6s] group-data-open/nav:translate-y-0 group-data-open/nav:opacity-100">
          <ButtonLink href="/contact" label="Start a project" magnetic={false} onClick={onClose} />
        </div>
      </nav>
    </div>
  );
}
