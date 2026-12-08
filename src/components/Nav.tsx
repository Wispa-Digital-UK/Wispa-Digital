"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ButtonLink } from "@/components/site/Button";
import { Logo } from "@/components/site/Logo";
import { Roll } from "@/components/site/Roll";
import { nav } from "@/lib/content";

const burgerLine =
  "absolute inset-x-3.75 h-[1.5px] bg-fg transition-[top,rotate] duration-500 ease-out-expo group-data-open/nav:top-[23.5px]";

export default function Nav() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const on = (href: string) => pathname === href || pathname.startsWith(href + "/");

  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const y = window.scrollY;
      const el = ref.current;
      if (!el) return;
      el.toggleAttribute("data-scrolled", y > 40);
      el.toggleAttribute("data-hidden", y > 400 && y > last && !el.hasAttribute("data-open"));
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
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <header
      ref={ref}
      data-nav
      data-open={open || undefined}
      className="group/nav fixed inset-x-0 top-0 z-200 transition-transform duration-700 ease-out-expo before:absolute before:inset-0 before:border-b before:border-line before:bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] before:opacity-0 before:backdrop-blur-[10px] before:transition-opacity before:duration-500 before:ease-[ease] data-hidden:-translate-y-[110%] data-open:before:opacity-100 data-scrolled:before:opacity-100"
    >
      <div className="wrap relative flex h-22 items-center gap-10 transition-[height] duration-500 ease-out-expo group-data-scrolled/nav:h-18.5">
        <Link className="mt-2.5" href="/" aria-label="Wispa Digital, home">
          <Logo />
        </Link>
        <nav className="ml-auto flex gap-8.5 text-[15px] leading-none font-medium text-fg-2 max-xl:gap-5.5 max-lg:hidden" aria-label="Primary">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on(n.href) ? "page" : undefined}
              className="relative block py-1.5 transition-colors duration-400 ease-[ease] [--roll:var(--fg)] after:absolute after:-bottom-1 after:left-1/2 after:-ml-0.5 after:size-1 after:scale-0 after:rounded-full after:bg-accent after:transition-transform after:duration-500 after:ease-out-expo aria-[current=page]:text-fg aria-[current=page]:after:scale-100"
            >
              <Roll text={n.label} />
            </Link>
          ))}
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
      <div
        id="menu"
        aria-hidden={!open}
        className="fixed inset-0 -z-1 flex items-end bg-canvas pb-12 [clip-path:inset(0_0_100%_0)] transition-[clip-path] duration-900 ease-out-expo group-data-open/nav:[clip-path:inset(0_0_0_0)]"
      >
        <nav className="wrap grid gap-1" aria-label="Mobile">
          {nav.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              style={{ transitionDelay: open ? `${0.08 + i * 0.05}s` : "0s" }}
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
              className="flex translate-y-10 items-baseline gap-4.5 border-b border-line py-2.5 font-display text-[clamp(36px,10vw,64px)] leading-none font-bold tracking-[-0.04em] opacity-0 [transition:translate_0.8s_var(--ease-out-expo),opacity_0.6s] group-data-open/nav:translate-y-0 group-data-open/nav:opacity-100"
            >
              <small className="font-sans text-xs leading-none font-semibold tracking-[0.1em] text-accent">0{i + 1}</small>
              {n.label}
            </Link>
          ))}
          <ButtonLink
            href="/contact"
            label="Start a project"
            magnetic={false}
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
            className="mt-6 justify-self-start"
          />
        </nav>
      </div>
    </header>
  );
}
