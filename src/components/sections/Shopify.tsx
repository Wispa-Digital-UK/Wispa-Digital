"use client";

import { useRef, useState, type CSSProperties } from "react";
import { gsap, ScrollTrigger, useGSAP, splitReveal, batchReveal, reducedMotion } from "@/lib/gsap";
import { createShopArt } from "@/lib/shopifyArt";
import { shopify } from "@/lib/content";
import { cn } from "@/lib/utils";
import { ButtonLink } from "@/components/site/Button";
import { SectionHead } from "@/components/site/SectionHead";

/* How the drawing looks in each state: theme layer, app layer, beams between them, and how far the theme lifts away. */
const LOOK = [
  { theme: 1, app: 0.32, link: 0.25, lift: 0 },
  { theme: 0.26, app: 1, link: 0.45, lift: 0.9 },
  { theme: 1, app: 1, link: 1, lift: 0.25 },
];

/** Wispa's Shopify speciality: custom themes and custom apps, presented as two layers of one system.
    Desktop pins and scroll moves Theme → App → Together; the switch jumps between them. */
export default function Shopify({ n = "01" }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const visRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const art = useRef<ReturnType<typeof createShopArt> | null>(null);
  const pinned = useRef<ScrollTrigger | null>(null);

  const go = (i: number) => {
    if (i === activeRef.current) return;
    activeRef.current = i;
    setActive(i);
    const a = art.current;
    if (!a) return;
    if (reducedMotion()) { Object.assign(a.params, LOOK[i]); a.renderOnce(); return; }
    gsap.to(a.params, { ...LOOK[i], duration: 1.4, ease: "power3.inOut", overwrite: true });
  };
  const pick = (i: number) => {
    const st = pinned.current;
    if (!st) return go(i);
    const y = st.start + ((st.end - st.start) * i) / (shopify.length - 1);
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: "smooth" });
  };

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector("#shop-h"));
      batchReveal(el);
      const canvas = canvasRef.current!;
      const a = createShopArt(canvas);
      art.current = a;
      Object.assign(a.params, LOOK[0]);
      a.renderOnce();
      const reduce = reducedMotion();
      const ro = new ResizeObserver(() => a.resize()); ro.observe(canvas);
      const io = new IntersectionObserver(([e]) => (e.isIntersecting && !reduce ? a.start() : a.stop()));
      io.observe(canvas);
      const vis = visRef.current!;
      const move = (e: PointerEvent) => { const r = vis.getBoundingClientRect(); a.pointer((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); };
      const leave = () => a.pointer(0, 0);
      vis.addEventListener("pointermove", move); vis.addEventListener("pointerleave", leave);
      const off = () => { ro.disconnect(); io.disconnect(); a.stop(); vis.removeEventListener("pointermove", move); vis.removeEventListener("pointerleave", leave); };
      if (reduce) return off;

      const mm = gsap.matchMedia();
      mm.add("(min-width: 1001px)", () => {
        const stage = stageRef.current!;
        const bar = barRef.current!;
        const steps = shopify.length - 1;
        pinned.current = ScrollTrigger.create({
          trigger: stage,
          start: () => `top ${Math.max(84, (window.innerHeight - stage.offsetHeight) / 2 + 24)}px`,
          end: () => `+=${window.innerHeight * 0.75 * steps}`,
          pin: true, anticipatePin: 1, invalidateOnRefresh: true,
          snap: { snapTo: 1 / steps, duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: "power2.inOut" },
          onUpdate: (self) => { gsap.set(bar, { scaleX: self.progress }); go(Math.round(self.progress * steps)); },
        });
        return () => { pinned.current = null; };
      });
      return () => { mm.revert(); off(); };
    },
    { scope: root },
  );

  return (
    <section ref={root} id="shopify" className="relative section-y" aria-labelledby="shop-h">
      <div className="wrap">
        <SectionHead
          n={n}
          label="Our speciality · Shopify"
          titleId="shop-h"
          title={<>Shopify, built from the storefront <em>to the engine.</em></>}
        >
          <p className="type-lead max-w-[30em]" data-reveal>
            Custom themes and custom apps are what we do best. Commission either, or have one team build both as a single system.
          </p>
        </SectionHead>
        <div
          ref={stageRef}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-center gap-[clamp(32px,5vw,96px)] lg:max-2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:max-2xl:gap-10 max-lg:grid-cols-1 max-lg:gap-9"
        >
          <div>
            <div
              role="tablist"
              aria-label="Shopify services"
              style={{ "--i": active } as CSSProperties}
              className="relative mb-[clamp(36px,4.5vh,56px)] grid max-w-[460px] grid-cols-3 rounded-full p-1.5 shadow-[inset_0_0_0_1px_var(--line-2)] lg:[@media(max-height:860px)]:mb-7.5 max-lg:max-w-none"
              data-reveal
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-1.5 left-1.5 w-[calc((100%-12px)/3)] translate-x-[calc(var(--i)*100%)] rounded-full bg-accent shadow-[0_0_34px_-8px_var(--accent)] transition-transform duration-850 ease-out-expo"
              />
              {shopify.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  id={`shop-tab-${s.key}`}
                  aria-selected={i === active}
                  aria-controls={`shop-p-${s.key}`}
                  onClick={() => pick(i)}
                  className={cn(
                    "relative z-1 flex h-12 items-center justify-center gap-2 rounded-full text-[15px] leading-none font-semibold transition-colors duration-500 ease-out-expo",
                    i === active ? "text-accent-ink" : "text-fg-2 hover:text-fg",
                  )}
                >
                  <span className="text-[10.5px] tracking-[0.12em] opacity-60">0{i + 1}</span>
                  {s.tab}
                </button>
              ))}
              <span className="absolute inset-x-6.5 -bottom-4 h-px bg-line max-lg:hidden" aria-hidden="true">
                <i ref={barRef} className="block h-full origin-left bg-accent [transform:scaleX(0)]" />
              </span>
            </div>
            <div className="grid">
              {shopify.map((s, i) => {
                const on = i === active;
                return (
                  <div
                    key={s.key}
                    role="tabpanel"
                    id={`shop-p-${s.key}`}
                    aria-labelledby={`shop-tab-${s.key}`}
                    aria-hidden={!on}
                    className={cn(
                      "col-start-1 row-start-1 transition-[opacity,translate,visibility] ease-[ease,var(--ease-out-expo),ease]",
                      on
                        ? "visible translate-y-0 opacity-100 duration-[0.6s,1s,0s] delay-[0.15s,0.15s,0s]"
                        : "invisible translate-y-7 opacity-0 duration-[0.45s,0.9s,0s] delay-[0s,0s,0.45s]",
                    )}
                  >
                    <p className="type-label text-[12px] text-accent">{s.kicker}</p>
                    <h3 className="mt-4.5 font-display text-[clamp(32px,3vw,50px)] leading-[1.02] font-bold tracking-[-0.045em] text-balance lg:[@media(max-height:860px)]:mt-3.5 lg:[@media(max-height:860px)]:text-[clamp(28px,2.6vw,40px)]">
                      {s.title}
                    </h3>
                    <p className="mt-5 max-w-[34em] text-fg-2 lg:[@media(max-height:860px)]:mt-3.5 lg:[@media(max-height:860px)]:text-[16px]">{s.text}</p>
                    <ul className="mt-7 grid grid-cols-2 gap-x-7 border-t border-line lg:[@media(max-height:860px)]:mt-5 lg:max-2xl:grid-cols-1">
                      {s.items.map((x, j) => (
                        <li
                          key={x}
                          style={{ "--j": j } as CSSProperties}
                          className={cn(
                            "flex items-baseline gap-3 border-b border-line py-3 text-[14.5px] text-fg-2 transition-[opacity,translate] duration-[0.4s,0.7s] ease-[ease,var(--ease-out-expo)]",
                            "before:size-1.5 before:flex-none before:rounded-[2px] before:bg-accent before:[transform:rotate(45deg)_translateY(-2px)]",
                            "lg:[@media(max-height:860px)]:py-2.25 lg:[@media(max-height:860px)]:text-[14px]",
                            on ? "translate-y-0 opacity-100 delay-[calc(0.3s+var(--j)*0.06s)]" : "translate-y-2.5 opacity-0",
                            j >= 3 && "lg:max-2xl:hidden",
                          )}
                        >
                          {x}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-8 flex flex-wrap items-center justify-between gap-x-7 gap-y-4.5 lg:[@media(max-height:860px)]:mt-5.5">
                      <span className="text-[11px] leading-[1.5] font-semibold tracking-[0.16em] text-muted uppercase lg:[@media(max-height:860px)]:hidden">{s.stack.join(" · ")}</span>
                      <ButtonLink href="/contact" label={s.cta} size="sm" tabIndex={on ? 0 : -1} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div
            ref={visRef}
            aria-hidden="true"
            className="relative aspect-[1/0.94] max-h-[calc(100vh-130px)] w-full overflow-hidden rounded-panel bg-surface bg-[radial-gradient(60%_55%_at_50%_52%,var(--glow),transparent_70%)] shadow-[inset_0_0_0_1px_var(--line)] before:absolute before:inset-0 before:bg-[radial-gradient(var(--grid)_1px,transparent_1.4px)] before:bg-size-[22px_22px] before:mask-[radial-gradient(circle,#000_35%,transparent_80%)] max-lg:-order-1 max-lg:max-w-[600px] max-lg:justify-self-center"
            data-reveal
          >
            <canvas ref={canvasRef} className="absolute inset-0 size-full font-sans" />
            <div className="absolute inset-x-7 top-6.5 flex justify-between type-label text-[10.5px] tracking-[0.18em] text-muted">
              <span>Wispa for Shopify</span>
              <span>0{active + 1} / 03</span>
            </div>
            <div className="absolute inset-x-7 bottom-6 flex flex-wrap gap-x-5.5 gap-y-2 type-label text-[10.5px] tracking-[0.14em] text-muted">
              <LegendItem on={active !== 1}>Theme layer</LegendItem>
              <LegendItem on={active !== 0}>App layer</LegendItem>
              <LegendItem on={active === 2} beam>Connected</LegendItem>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function LegendItem({ on, beam = false, children }: { on: boolean; beam?: boolean; children: string }) {
  return (
    <span className={cn("inline-flex items-center gap-[9px] transition-[opacity,color] duration-600", on ? "text-fg-2 opacity-100" : "opacity-45")}>
      <i
        className={
          beam
            ? "h-[1.5px] w-3.5 bg-accent shadow-[0_0_8px_var(--accent)]"
            : "size-[9px] border border-accent bg-[rgb(92_227_223/0.18)] [transform:rotate(45deg)_scaleY(0.6)]"
        }
      />
      {children}
    </span>
  );
}
