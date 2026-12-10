"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Signal } from "@/components/icons";
import { ButtonLink } from "@/components/site/ButtonLink";
import { Eyebrow } from "@/components/site/Eyebrow";
import { TextLink } from "@/components/site/TextLink";
import { fitCanvas } from "@/lib/canvas";
import { cssVarRgb } from "@/lib/color";
import { isViewportBelow, reducedMotion } from "@/lib/device";
import { onFirstInteraction } from "@/lib/interaction";
import { introDelay } from "@/lib/intro";
import { loadMotion } from "@/lib/motion";
import { accentWords } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { MorphTween, SculptureApi } from "@/types/canvas";
import type { Motion } from "@/types/motion";
import type { SectionProps } from "@/types/page-builder";
import type { HeroCycleControl } from "@/types/sections";

const HOLD = 5.2; // seconds each department holds before the next

export default function Hero({ content }: SectionProps<"hero">) {
  const { departments, primaryLabel, primaryHref, secondaryLabel, secondaryHref } = content;
  const primary = primaryLabel && primaryHref;
  const secondary = secondaryLabel && secondaryHref;
  /* The headline, a word at a time: each word rises in its own mask. */
  const title = accentWords(content.title);
  const root = useRef<HTMLElement>(null);
  const fieldRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0); // 0 = the Wispa signal, 1–5 = departments
  const api = useRef<HeroCycleControl | null>(null);

  useEffect(() => {
    const el = root.current!;
    const reduce = reducedMotion();
    const field = fieldRef.current!;
    const gl = glRef.current!;
    const stage = stageRef.current!;
    const ctx = field.getContext("2d")!;
    let sculpture: SculptureApi | null = null;
    let motion: Motion | null = null;
    let motionCtx: gsap.Context | undefined;
    let destroyed = false;

    /* ── Dot field, lit by the pointer ── */
    let w = 0, h = 0, accent = "92,227,223", fg = "237,244,246";
    let mx = -999, my = -999, sx = -999, sy = -999, raf = 0, running = false, visible = true;
    const colours = () => { accent = cssVarRgb("--accent"); fg = cssVarRgb("--fg"); };
    let settled = false; // true once the glow has caught up with the pointer and a frame was drawn there
    const drawField = (force = false) => {
      const nx = sx + (mx - sx) * 0.08, ny = sy + (my - sy) * 0.08;
      const still = Math.abs(nx - sx) < 0.05 && Math.abs(ny - sy) < 0.05;
      sx = nx; sy = ny;
      // ~1,800 rects a frame is the most expensive thing on the page: skip frames where nothing moved.
      if (still && settled && !force) return;
      settled = still;
      ctx.clearRect(0, 0, w, h);
      const gap = 34;
      for (let x = gap / 2; x < w; x += gap) {
        for (let y = gap / 2; y < h; y += gap) {
          const lit = Math.max(0, 1 - Math.hypot(x - sx, y - sy) / 260);
          ctx.fillStyle = `rgba(${lit > 0.02 ? accent : fg},${0.055 + lit * 0.5})`;
          ctx.fillRect(x - 0.8 - lit, y - 0.8 - lit, 1.6 + lit * 2, 1.6 + lit * 2);
        }
      }
    };
    const loop = () => { drawField(); if (running) raf = requestAnimationFrame(loop); };
    const place = () => {
      const g = gl.getBoundingClientRect(), s = stage.getBoundingClientRect();
      sculpture?.place(s.left - g.left + s.width / 2, s.top - g.top + s.height / 2, Math.min(s.width, s.height) * 0.45);
    };
    const size = () => {
      const r = field.getBoundingClientRect();
      w = r.width; h = r.height;
      fitCanvas(field, ctx, w, h);
      sculpture?.resize(); place();
      drawField(true); // resizing clears the canvas
      if (!running) sculpture?.renderOnce();
    };
    const setRunning = (on: boolean) => {
      on = on && !reduce;
      if (on === running) return;
      running = on;
      if (on) { raf = requestAnimationFrame(loop); sculpture?.start(); } else { cancelAnimationFrame(raf); sculpture?.stop(); }
    };

    colours(); size();
    const ro = new ResizeObserver(size); ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(visible && !document.hidden); });
    io.observe(el);
    const onVis = () => setRunning(visible && !document.hidden);
    document.addEventListener("visibilitychange", onVis);

    /* ── Department cycle: it only animates once GSAP is in; before that a choice just swaps the copy ── */
    let current = 0, user = 0;
    let hold: gsap.core.Tween | null = null;
    const bars = Array.from(el.querySelectorAll<HTMLElement>("[data-sculpt-bar]"));
    const morphTween: MorphTween = (o, done) => motion!.gsap.to(o, { value: 1, duration: 2.6, ease: "none", onComplete: done });
    const next = () => go(current >= bars.length ? 1 : current + 1);
    const go = (i: number, byUser = false) => {
      if (byUser) user = performance.now();
      hold?.kill();
      const gsap = motion?.gsap;
      gsap?.set(bars, { scaleX: 0 });
      if (i !== current) {
        current = i;
        setActive(i);
        sculpture?.morph(i, morphTween, reduce);
        const desc = el.querySelector("[data-sculpt-desc] > span");
        if (gsap && desc && !reduce) gsap.fromTo(desc, { yPercent: 110 }, { yPercent: 0, duration: 1.1, delay: 0.25 });
      }
      if (!gsap || reduce || i === 0) return;
      // A user's choice holds longer before the cycle resumes.
      hold = gsap.fromTo(bars[i - 1], { scaleX: 0 }, { scaleX: 1, duration: byUser ? HOLD * 2 : HOLD, ease: "none", onComplete: next });
    };
    api.current = { go };

    /* ── Pointer ── */
    const onMove = (e: PointerEvent) => {
      const r = field.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      sculpture?.pointer(e.clientX - r.left, e.clientY - r.top);
    };
    const onLeave = () => { mx = -999; my = -999; sculpture?.leave(); };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);

    /* ── First interaction: GSAP and the WebGL sculpture. The intro itself is CSS; the signal mark stands in until then ── */
    const stopWaiting = onFirstInteraction(() => {
      Promise.all([loadMotion(), import("@/lib/sculpture")]).then(([m, { createSculpture }]) => {
        if (destroyed) return;
        motion = m;
        const { gsap, ScrollTrigger } = m;
        try {
          const small = isViewportBelow(1000);
          sculpture = createSculpture(gl, "ink", small ? 7000 : 12000);
          sculpture.resize(); place();
          el.dataset.gl = "on";
          if (current) sculpture.morph(current, morphTween, true);
          if (running) sculpture.start(); else sculpture.renderOnce();
        } catch {
          el.dataset.gl = "off";
        }
        motionCtx = gsap.context(() => {
          if (sculpture && reduce) { sculpture.uniforms.uP.value = 1; sculpture.renderOnce(); }
          if (reduce) return;
          if (sculpture) {
            gsap.to(sculpture.uniforms.uP, { value: 1, duration: 3.2, ease: "none", delay: 0.15 });
            gsap.delayedCall(4.2, () => { if (current === 0 && performance.now() - user > 1000) go(1); });
          }
          /* Scroll: copy lifts away, particles disperse */
          gsap.to("[data-hero-copy]", { yPercent: -16, autoAlpha: 0.1, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
          gsap.to("[data-sculpt-ui]", { y: -40, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: "[data-sculpt-ui]", start: "top 30%", end: "bottom top", scrub: true } });
          const sc = { v: 0 };
          gsap.to(sc, { v: 1, ease: "none", onUpdate: () => sculpture?.scatter(sc.v), scrollTrigger: { trigger: stage, start: "center 45%", end: "bottom top", scrub: 0.6 } });
        }, el);
        ScrollTrigger.refresh();
      });
    });

    return () => {
      destroyed = true;
      stopWaiting();
      setRunning(false); sculpture?.destroy(); ro.disconnect(); io.disconnect(); hold?.kill(); motionCtx?.revert();
      document.removeEventListener("visibilitychange", onVis);
      el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const d = active > 0 ? departments[active - 1] : null;
  return (
    <section
      ref={root}
      id="top"
      aria-labelledby="hero-title"
      className="group/hero relative isolate flex min-h-svh flex-col overflow-hidden pt-30 after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:-z-1 after:h-[40%] after:bg-[linear-gradient(transparent,var(--bg))] max-lg:pt-27.5"
    >
      <canvas ref={fieldRef} aria-hidden="true" className="absolute inset-0 -z-2 size-full" />
      <canvas ref={glRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 size-full" />
      <div className="wrap grid flex-1 grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)] items-center gap-[clamp(24px,4vw,72px)] max-lg:grid-cols-1 max-lg:gap-14 max-lg:pb-6">
        <div className="relative z-2" data-hero-copy>
          <Eyebrow n={<Signal className="w-[15px] text-accent" />} className="mb-[clamp(24px,3.4vh,40px)] animate-lift" style={introDelay(0.05)}>
            {content.label}
          </Eyebrow>
          <h1
            id="hero-title"
            className="type-display text-[clamp(54px,7.3vw,128px)] leading-[0.96] tracking-[-0.052em] max-sm:text-[clamp(44px,13vw,64px)]"
          >
            {title.map(({ word, accent }, i) => (
              <Fragment key={i}>
                {i > 0 && " "}
                <span className="-mb-[0.14em] inline-block overflow-y-clip pb-[0.14em] align-top">
                  <span className="inline-block origin-bottom-left animate-rise" style={introDelay(i * 0.035)}>
                    {accent ? <em>{word}</em> : word}
                  </span>
                </span>
              </Fragment>
            ))}
          </h1>
          <div className="mt-[clamp(32px,5vh,56px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-7 max-sm:flex-col max-sm:items-start">
            <p className="type-lead max-w-[25em] animate-lift" style={introDelay(0.1)}>
              {content.lead}
            </p>
            {primary || secondary ? (
              <div className="flex animate-lift items-center gap-7 max-sm:flex-wrap max-sm:gap-4.5" style={introDelay(0.15)}>
                {primary ? <ButtonLink href={primaryHref} label={primaryLabel} /> : null}
                {secondary ? <TextLink href={secondaryHref} label={secondaryLabel} arrow="s" className="[&_svg]:size-[15px]" /> : null}
              </div>
            ) : null}
          </div>
        </div>
        <div className="relative z-1 grid justify-items-center gap-[clamp(18px,3vh,34px)]">
          <div
            ref={stageRef}
            aria-hidden="true"
            className="relative grid aspect-square w-[min(100%,560px)] place-items-center before:absolute before:inset-[8%] before:rounded-full before:bg-[radial-gradient(circle,var(--glow),transparent_68%)] before:blur-[10px] max-lg:w-[min(100%,460px)]"
          >
            <Signal className="w-[42%] text-accent transition-opacity duration-600 group-data-[gl=on]/hero:opacity-0" />
          </div>
          <div className="w-[min(100%,520px)]" data-sculpt-ui>
            <div className="grid animate-lift grid-cols-[auto_minmax(0,1fr)] items-baseline gap-4.5 pb-4 max-sm:grid-cols-1 max-sm:gap-2.5" style={introDelay(0.1)}>
              <span className="type-label whitespace-nowrap text-accent tabular-nums">
                {d ? `0${active} / 0${departments.length}` : content.departmentsLabel}
              </span>
              <p className="overflow-hidden text-right text-[14.5px] leading-[1.4] text-fg-2 max-sm:text-left" aria-live="polite" data-sculpt-desc>
                <span key={active} className="block">{d ? d.text : content.departmentsText}</span>
              </p>
            </div>
            <ol
              className="grid animate-lift grid-cols-5 border-t border-line-2 max-sm:grid-cols-[repeat(5,auto)] max-sm:justify-between max-sm:gap-x-2.5"
              style={introDelay(0.15)}
              aria-label="Departments"
            >
              {departments.map((dep, i) => {
                const on = active === i + 1;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      className={cn(
                        "relative w-full pt-4 pb-1 text-left font-display text-[13.5px] leading-none font-semibold tracking-[-0.01em] transition-colors duration-500 ease-out-expo hover:text-fg max-sm:text-[12.5px]",
                        on ? "text-fg" : "text-muted",
                      )}
                      aria-pressed={on}
                      onClick={() => api.current?.go(i + 1, true)}
                      onPointerEnter={(e) => { if (e.pointerType === "mouse") api.current?.go(i + 1, true); }}
                    >
                      <span className={cn("inline-block transition-transform duration-600 ease-out-expo", on && "-translate-y-0.5")}>{dep.name}</span>
                      <span className="absolute right-2.5 -top-px left-0 h-px overflow-hidden max-sm:right-0" aria-hidden="true">
                        <b className="block h-full origin-left bg-accent [transform:scaleX(0)]" data-sculpt-bar />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
      <div className="wrap flex items-center justify-between pt-7 pb-8 type-label text-muted">
        <span className="inline-flex animate-lift items-center gap-3" style={introDelay(0.05)}>
          <i className="size-2 rounded-full bg-accent shadow-[0_0_0_4px_var(--glow)]" />
          {content.status}
        </span>
        <span className="inline-flex animate-lift items-center gap-3.5 max-sm:hidden" style={introDelay(0.1)}>
          {content.scrollHint}
          <span className="grid h-8 w-5 justify-items-center rounded-xl pt-1.75 shadow-[inset_0_0_0_1.5px_var(--line-2)]">
            <i className="h-[7px] w-0.5 animate-wheel rounded-[2px] bg-accent" />
          </span>
        </span>
      </div>
    </section>
  );
}
