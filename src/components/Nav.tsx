"use client";

import { useEffect, useRef, useState } from "react";
import type { FocusEvent, MouseEvent, PointerEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Chevron } from "@/components/icons";
import { MobileMenu } from "@/components/nav/MobileMenu";
import { ServicesMenu } from "@/components/nav/ServicesMenu";
import { ButtonLink } from "@/components/site/ButtonLink";
import { Logo } from "@/components/site/Logo";
import { Roll } from "@/components/site/Roll";
import { nav } from "@/lib/content";
import { isActivePath } from "@/lib/navigation";

const navLink =
  "relative block py-1.5 transition-colors duration-400 ease-[ease] [--roll:var(--fg)] after:absolute after:-bottom-1 after:left-1/2 after:-ml-0.5 after:size-1 after:scale-0 after:rounded-full after:bg-accent after:transition-transform after:duration-500 after:ease-out-expo aria-[current=page]:text-fg aria-[current=page]:after:scale-100";

const burgerLine =
  "absolute inset-x-3.75 h-[1.5px] bg-fg transition-[top,rotate] duration-500 ease-out-expo group-data-open/nav:top-[23.5px]";

export default function Nav() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [mega, setMega] = useState(false);
  const closeTimer = useRef<number>(undefined);
  const pathname = usePathname();

  const showMega = () => {
    window.clearTimeout(closeTimer.current);
    setMega(true);
  };
  const megaHandlers = {
    onPointerEnter: (e: PointerEvent) => e.pointerType === "mouse" && showMega(),
    onPointerLeave: () => {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(() => setMega(false), 150);
    },
    onFocus: showMega,
    onBlur: (e: FocusEvent<HTMLDivElement>) => !e.currentTarget.contains(e.relatedTarget) && setMega(false),
    onClick: (e: MouseEvent) => (e.target as Element).closest("a") && setMega(false),
  };

  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const y = window.scrollY;
      const el = ref.current;
      if (!el) return;
      el.toggleAttribute("data-scrolled", y > 40);
      el.toggleAttribute("data-hidden", y > 400 && y > last && !el.hasAttribute("data-open") && !el.hasAttribute("data-mega"));
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const l = window.__lenis;
    if (open) l?.stop();
    else l?.start();
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      setMega(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  return (
    <header
      ref={ref}
      data-nav
      data-open={open || undefined}
      data-mega={mega || undefined}
      className="group/nav fixed inset-x-0 top-0 z-200 transition-transform duration-700 ease-out-expo before:absolute before:inset-0 before:border-b before:border-line before:bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] before:opacity-0 before:backdrop-blur-[10px] before:transition-opacity before:duration-500 before:ease-[ease] data-hidden:-translate-y-[110%] data-mega:before:opacity-100 data-open:before:opacity-100 data-scrolled:before:opacity-100"
    >
      <div className="wrap flex h-22 items-center gap-10 transition-[height] duration-500 ease-out-expo group-data-scrolled/nav:h-18.5">
        <Link className="relative mt-2.5" href="/" aria-label="Wispa Digital, home">
          <Logo />
        </Link>
        <nav className="ml-auto flex gap-8.5 text-[15px] leading-none font-medium text-fg-2 max-xl:gap-5.5 max-lg:hidden" aria-label="Primary">
          {nav.map((n) => {
            const current = isActivePath(pathname, n.href) ? "page" : undefined;
            if (n.href !== "/services") {
              return (
                <Link key={n.href} href={n.href} aria-current={current} className={navLink}>
                  <Roll text={n.label} />
                </Link>
              );
            }
            return (
              <div key={n.href} className="flex items-center gap-1.5" {...megaHandlers}>
                <Link href={n.href} aria-current={current} aria-expanded={mega} aria-controls="services-menu" className={navLink}>
                  <Roll text={n.label} />
                </Link>
                <Chevron className="relative size-3.5 text-muted transition-[rotate,color] duration-500 ease-out-expo group-data-mega/nav:rotate-180 group-data-mega/nav:text-fg" />
                <ServicesMenu />
              </div>
            );
          })}
        </nav>
        <ButtonLink href="/contact" label="Start a project" size="sm" className="ml-2 max-lg:hidden" />
        <button
          className="relative ml-auto hidden size-12 rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] max-lg:block"
          type="button"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <i className={`${burgerLine} top-5 group-data-open/nav:rotate-45`} />
          <i className={`${burgerLine} top-6.75 group-data-open/nav:-rotate-45`} />
        </button>
      </div>
      <MobileMenu open={open} onClose={() => setOpen(false)} />
    </header>
  );
}
