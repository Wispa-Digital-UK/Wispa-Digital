"use client";

import { useRef, useState, type CSSProperties } from "react";
import { ButtonLink } from "@/components/site/Button";
import { SectionHead } from "@/components/site/SectionHead";
import { TextLink } from "@/components/site/TextLink";
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from "@/lib/gsap";
import { pricing } from "@/lib/content";
import { cn } from "@/lib/utils";

type Mode = keyof typeof pricing;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const MODES: Array<{ key: Mode; label: string }> = [
  { key: "build", label: "Shopify builds" },
  { key: "monthly", label: "Monthly partnership" },
];

/** Price that rolls digit by digit when it changes, like an odometer. */
function Odo({ value }: { value: string }) {
  const chars = Array.from(value).reverse();
  return (
    <span className="inline-flex items-start font-display text-[clamp(52px,4.8vw,80px)] leading-none font-bold tracking-[-0.05em] tabular-nums" aria-label={`£${value}`}>
      <span className="mt-[0.12em] mr-[0.08em] text-[0.45em] text-accent" aria-hidden="true">
        £
      </span>
      <span className="inline-flex" aria-hidden="true">
        {chars
          .map((c, i) =>
            /\d/.test(c) ? (
              <span key={`d${i}`} className="inline-block h-[1em] overflow-hidden" style={{ "--n": Number(c), "--k": i } as CSSProperties}>
                <span className="flex translate-y-[calc(var(--n)*-1em)] flex-col transition-transform delay-[calc(var(--k)*70ms)] duration-1200 ease-[cubic-bezier(0.7,0,0.15,1)]">
                  {DIGITS.map((d) => (
                    <i key={d} className="block h-[1em] text-center not-italic">
                      {d}
                    </i>
                  ))}
                </span>
              </span>
            ) : (
              <span key={`s${i}`} className="inline-block">
                {c}
              </span>
            ),
          )
          .reverse()}
      </span>
    </span>
  );
}

export default function Pricing() {
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("build");

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector("h2"));
      batchReveal(el);
      if (reducedMotion()) return;
      const cards = Array.from(grid.current!.children) as HTMLElement[];
      gsap.fromTo(cards, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.1, duration: 1.1, scrollTrigger: { trigger: grid.current, start: "top 85%", once: true, toggleActions: "play play none none" } });
      const offs = cards.map((c) => {
        const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); c.style.setProperty("--mx", `${e.clientX - r.left}px`); c.style.setProperty("--my", `${e.clientY - r.top}px`); };
        c.addEventListener("pointermove", move);
        return () => c.removeEventListener("pointermove", move);
      });
      return () => offs.forEach((f) => f());
    },
    { scope: root },
  );

  const switchTo = (m: Mode) => {
    if (m === mode) return;
    setMode(m);
    if (reducedMotion() || !root.current) return;
    gsap.fromTo(root.current.querySelectorAll("[data-swap]"), { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.05, ease: "power3.out" });
  };

  const plans = pricing[mode];
  return (
    <section className="relative section-y" id="pricing" ref={root} aria-labelledby="price-h">
      <div className="wrap">
        <SectionHead n="09" label="Pricing" titleId="price-h" title={<>Clear starting points. <em>Scoped to you.</em></>}>
          <p className="max-w-[30em] type-lead" data-reveal>
            Every project is quoted after a short discovery call. These are typical starting points so you can plan with confidence.
          </p>
        </SectionHead>
        <div
          className="relative mb-10 inline-grid grid-cols-2 rounded-full bg-surface p-1.5 shadow-[inset_0_0_0_1px_var(--line-2),var(--shadow)] max-lg:grid max-lg:w-full"
          role="radiogroup"
          aria-label="Pricing type"
          data-reveal
        >
          <span
            className={cn(
              "absolute inset-y-1.5 left-1.5 w-[calc((100%-12px)/2)] rounded-full bg-fg transition-transform duration-850 ease-out-expo",
              mode === "monthly" && "translate-x-full",
            )}
            aria-hidden="true"
          />
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              role="radio"
              aria-checked={mode === m.key}
              className={cn(
                "relative z-1 h-12.5 rounded-full px-7 text-[15px] leading-none font-semibold text-fg-2 transition-colors duration-500 ease-out-expo max-lg:px-3 max-lg:text-[14px]",
                mode === m.key && "text-white",
              )}
              onClick={() => switchTo(m.key)}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 items-stretch gap-4.5 max-lg:grid-cols-1" ref={grid}>
          {plans.map((p, i) => (
            <article
              key={i}
              className={cn(
                "relative isolate flex flex-col overflow-hidden rounded-panel bg-surface p-[clamp(26px,2.6vw,40px)] shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] [--mx:50%] [--my:0%] transition-[translate] duration-800 ease-out-expo hover:-translate-y-1.5!",
                "before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(420px_circle_at_var(--mx)_var(--my),var(--glow),transparent_60%)] before:opacity-0 before:transition-opacity before:duration-500 hover:before:opacity-100",
                p.featured && [
                  "theme-dark bg-[#06101b] bg-[radial-gradient(120%_80%_at_85%_0%,rgb(92_227_223/0.2),transparent_55%)] text-fg shadow-[0_40px_90px_-40px_rgb(4_30_40/0.65)]",
                  "after:absolute after:inset-0 after:-z-1 after:rounded-[inherit] after:bg-[linear-gradient(160deg,rgb(92_227_223/0.7),transparent_40%,transparent_70%,rgb(92_227_223/0.35))] after:p-px after:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]",
                ],
              )}
            >
              <div className="flex min-h-[30px] items-center justify-between gap-3">
                <h3 className="font-display text-[clamp(22px,1.7vw,28px)] leading-[1.1] font-bold tracking-[-0.03em]" data-swap>
                  {p.name}
                </h3>
                {p.featured && <span className="flex-none rounded-full bg-accent px-3 py-1.75 type-label text-[10.5px] tracking-[0.14em] text-accent-ink">{p.tag}</span>}
              </div>
              <p className="mt-3 min-h-[3.2em] text-[15px] leading-[1.55] text-fg-2" data-swap>
                {p.text}
              </p>
              <div className="mt-8.5 mb-7.5 grid grid-cols-[auto] gap-1.5 border-b border-line pb-7.5">
                <span className="type-label tracking-[0.18em] text-muted">From</span>
                <Odo value={p.price} />
                <span className="type-label tracking-[0.18em] text-muted" data-swap>
                  {p.unit}
                </span>
              </div>
              <ul className="mb-8.5 grid gap-0.5">
                {p.items.map((x) => (
                  <li
                    key={x}
                    className="flex items-baseline gap-3 py-2 text-[14.5px] text-fg-2 before:h-2 before:w-3.5 before:flex-none before:border-b-[1.6px] before:border-l-[1.6px] before:border-accent before:transform-[rotate(-45deg)_translate(2px,-3px)]"
                    data-swap
                  >
                    {x}
                  </li>
                ))}
              </ul>
              <ButtonLink href="/contact" label="Get a quote" size="sm" variant={p.featured ? "solid" : "ghost"} className="mt-auto self-start" />
            </article>
          ))}
        </div>
        <div className="mt-[clamp(48px,5vw,72px)] flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line-2 pt-7" data-reveal>
          <p className="flex items-center gap-3 text-[14.5px] text-fg-2">
            <span className="size-2 flex-none rounded-full bg-accent shadow-[0_0_0_5px_var(--glow)]" aria-hidden="true" />
            Prices exclude VAT. Larger catalogues, integrations and custom features are scoped individually.
          </p>
          <TextLink href="/contact" label="Book a free discovery call" />
        </div>
      </div>
    </section>
  );
}
