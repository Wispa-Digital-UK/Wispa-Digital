"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/site/Logo";
import { useMotion } from "@/hooks/useMotion";
import { CONTACT_EMAIL } from "@/lib/contact";
import { footerNav } from "@/lib/content";
import { reducedMotion } from "@/lib/device";

const heading = "mb-1.5 type-label text-muted";
const link = "justify-self-start text-fg-2 transition-colors duration-300 ease-[ease] hover:text-accent";

export default function Footer() {
  const [time, setTime] = useState("");
  const markRef = useRef<HTMLDivElement>(null);

  /* The wordmark's letters rise into place as the page ends. */
  useMotion(({ gsap }) => {
    if (reducedMotion()) return;
    const mark = markRef.current!;
    // The rise is a CSS variable, not a transform: when ScrollTrigger re-measures after navigation, GSAP
    // re-reads transforms from the matrix and would bake the half-risen offset in as pixels.
    gsap.fromTo(mark.children, { "--rise": 70, opacity: 0 }, {
      "--rise": 0,
      opacity: 1,
      ease: "none",
      stagger: 0.08,
      // lives in the layout, so it is created before each page's pins: measure it after them
      scrollTrigger: { trigger: mark, start: "top bottom", end: "bottom bottom+=90", scrub: 0.6, refreshPriority: -1 },
    });
  });

  useEffect(() => {
    const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => setTime(format.format(new Date()));
    tick();
    const t = setInterval(tick, 20000);
    return () => clearInterval(t);
  }, []);

  return (
    <footer className="theme-dark relative overflow-hidden border-t border-line bg-canvas pt-20 text-fg">
      <div className="wrap grid grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] gap-10 max-lg:grid-cols-2 max-sm:grid-cols-1">
        <div className="max-lg:col-span-full">
          <Logo className="items-start" />
          <p className="mt-5.5 max-w-[22em] text-muted">Strategy, design, technology and AI, connected.</p>
        </div>
        <nav className="grid content-start gap-3 text-[15.5px]" aria-label="Footer">
          <span className={heading}>Explore</span>
          {footerNav.map((n) => (
            <Link key={n.href} href={n.href} className={link}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="grid content-start gap-3 text-[15.5px]">
          <span className={heading}>Contact</span>
          <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
            {CONTACT_EMAIL}
          </a>
          <Link href="/contact" className={link}>
            Start a project
          </Link>
        </div>
        <div className="grid content-start gap-3 text-[15.5px]">
          <span className={heading}>Local time</span>
          <b className="font-display text-[26px] leading-none font-bold text-accent">{time || "--:--"} PKT</b>
          <small className="text-muted">© 2026 Wispa Digital</small>
        </div>
      </div>
      <div
        ref={markRef}
        aria-hidden="true"
        className="mt-14 overflow-hidden text-center font-display text-[clamp(120px,26vw,420px)] leading-[0.9] font-extrabold tracking-[-0.06em] text-transparent select-none"
      >
        {Array.from("WiSPA").map((c, i) => (
          <span
            key={i}
            className="-mx-[0.03em] -mb-[0.06em] inline-block translate-y-[calc(var(--rise,0)*1%)] bg-linear-to-b from-[rgb(92_227_223/0.26)] to-[rgb(92_227_223/0.04)] to-94% bg-clip-text px-[0.03em] pt-[0.02em] pb-[0.06em]"
          >
            {c}
          </span>
        ))}
      </div>
    </footer>
  );
}
