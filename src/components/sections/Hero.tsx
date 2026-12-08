"use client";

import { useRef, useState } from "react";
import { gsap, ScrollTrigger, SplitText, useGSAP, reducedMotion } from "@/lib/gsap";
import { departments } from "@/lib/content";
import type { SculptureApi } from "@/lib/sculpture";
import { cn } from "@/lib/utils";
import { Signal } from "@/components/Icons";
import { ButtonLink } from "@/components/site/Button";
import { Eyebrow } from "@/components/site/Eyebrow";
import { TextLink } from "@/components/site/TextLink";

const HOLD = 5.2; // seconds each department holds before the next

function readVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#5ce3df";
}
function hexToRgb(h: string) {
  const m = h.replace("#", "").match(/.{2}/g);
  return m ? m.map((x) => parseInt(x, 16)).join(",") : "92,227,223";
}

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const fieldRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [active, setActive] = useState(0); // 0 = the Wispa signal, 1–5 = departments
  const api = useRef<{ go: (i: number, byUser?: boolean) => void } | null>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const reduce = reducedMotion();
      const field = fieldRef.current!;
      const gl = glRef.current!;
      const stage = stageRef.current!;
      const ctx = field.getContext("2d")!;
      let sculpture: SculptureApi | null = null;
      let destroyed = false;

      /* ── Dot field, lit by the pointer ── */
      let w = 0, h = 0, dpr = 1, accent = "92,227,223", fg = "237,244,246";
      let mx = -999, my = -999, sx = -999, sy = -999, raf = 0, running = false, visible = true;
      const colours = () => { accent = hexToRgb(readVar("--accent")); fg = hexToRgb(readVar("--fg")); };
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
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const r = field.getBoundingClientRect();
        w = r.width; h = r.height;
        field.width = w * dpr; field.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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

      /* ── Department cycle ── */
      let current = 0, user = 0;
      let hold: gsap.core.Tween | null = null;
      const bars = Array.from(el.querySelectorAll<HTMLElement>("[data-sculpt-bar]"));
      const morphTween = (o: { value: number }, done: () => void) => gsap.to(o, { value: 1, duration: 2.6, ease: "none", onComplete: done });
      const next = () => go(current >= departments.length ? 1 : current + 1);
      const go = (i: number, byUser = false) => {
        if (byUser) user = performance.now();
        hold?.kill();
        gsap.set(bars, { scaleX: 0 });
        if (i !== current) {
          current = i;
          setActive(i);
          sculpture?.morph(i, morphTween, reduce);
          const desc = el.querySelector("[data-sculpt-desc] > span");
          if (desc && !reduce) gsap.fromTo(desc, { yPercent: 110 }, { yPercent: 0, duration: 1.1, delay: 0.25 });
        }
        if (reduce || i === 0) return;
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

      /* ── Intro ── */
      const split = SplitText.create(titleRef.current!, { type: "lines,words", mask: "lines", linesClass: "split-line" });
      const intro = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
      intro
        .from(split.words, { yPercent: 118, rotate: 3, transformOrigin: "0% 100%", duration: 1.5, stagger: 0.055 })
        .from("[data-hero-eyebrow]", { autoAlpha: 0, y: 14, duration: 1.1 }, 0.1)
        .from("[data-hero-bottom] > *", { autoAlpha: 0, y: 24, duration: 1.2, stagger: 0.1 }, 0.5)
        .from("[data-sculpt-ui] > *", { autoAlpha: 0, y: 18, duration: 1.2, stagger: 0.08 }, 1.1)
        .from("[data-hero-foot] > *", { autoAlpha: 0, y: 12, duration: 1, stagger: 0.08 }, 1);
      let assembled = false;
      const assemble = () => {
        if (!sculpture || assembled || !introStarted) return;
        assembled = true;
        if (reduce) { sculpture.uniforms.uP.value = 1; sculpture.renderOnce(); return; }
        gsap.to(sculpture.uniforms.uP, { value: 1, duration: 3.2, ease: "none", delay: 0.15 });
        gsap.delayedCall(4.2, () => { if (current === 0 && performance.now() - user > 1000) go(1); });
      };
      let introStarted = false;
      const play = () => { introStarted = true; intro.play(); assemble(); };
      if (reduce) { intro.progress(1); introStarted = true; }
      else if (window.__introDone) play();
      else window.addEventListener("wispa:intro", play, { once: true });

      /* ── WebGL, loaded after first paint ── */
      import("@/lib/sculpture").then(({ createSculpture }) => {
        if (destroyed) return;
        try {
          const small = window.matchMedia("(max-width: 1000px)").matches;
          sculpture = createSculpture(gl, "ink", small ? 7000 : 12000);
          sculpture.resize(); place();
          el.dataset.gl = "on";
          if (running) sculpture.start(); else sculpture.renderOnce();
          if (reduce) { sculpture.uniforms.uP.value = 1; sculpture.renderOnce(); }
          assemble();
        } catch {
          el.dataset.gl = "off";
        }
      });

      /* ── Scroll: copy lifts away, particles disperse ── */
      if (!reduce) {
        gsap.to("[data-hero-copy]", { yPercent: -16, autoAlpha: 0.1, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
        gsap.to("[data-sculpt-ui]", { y: -40, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: "[data-sculpt-ui]", start: "top 30%", end: "bottom top", scrub: true } });
        const sc = { v: 0 };
        gsap.to(sc, { v: 1, ease: "none", onUpdate: () => sculpture?.scatter(sc.v), scrollTrigger: { trigger: stage, start: "center 45%", end: "bottom top", scrub: 0.6 } });
      }
      ScrollTrigger.refresh();

      return () => {
        destroyed = true;
        setRunning(false); sculpture?.destroy(); ro.disconnect(); io.disconnect(); hold?.kill();
        document.removeEventListener("visibilitychange", onVis);
        window.removeEventListener("wispa:intro", play);
        el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerleave", onLeave); split.revert();
      };
    },
    { scope: root },
  );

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
          <Eyebrow n={<Signal className="w-[15px] text-accent" />} className="mb-[clamp(24px,3.4vh,40px)]" data-hero-eyebrow>
            Independent agency · Islamabad to worldwide
          </Eyebrow>
          <h1
            ref={titleRef}
            id="hero-title"
            className="type-display text-[clamp(54px,7.3vw,128px)] leading-[0.96] tracking-[-0.052em] max-sm:text-[clamp(44px,13vw,64px)]"
          >
            Built for attention. Engineered for <em>growth.</em>
          </h1>
          <div className="mt-[clamp(32px,5vh,56px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-7 max-sm:flex-col max-sm:items-start" data-hero-bottom>
            <p className="type-lead max-w-[25em]">We unite strategy, brand, digital products, engineering, growth and applied AI into one senior team.</p>
            <div className="flex items-center gap-7 max-sm:flex-wrap max-sm:gap-4.5">
              <ButtonLink href="/contact" label="Build with Wispa" />
              <TextLink href="#work" label="See our work" arrow="s" className="[&_svg]:size-[15px]" />
            </div>
          </div>
        </div>
        <div className="relative z-1 grid justify-items-center gap-[clamp(18px,3vh,34px)]">
          <div
            ref={stageRef}
            aria-hidden="true"
            className="relative grid aspect-square w-[min(100%,560px)] place-items-center before:absolute before:inset-[8%] before:rounded-full before:bg-[radial-gradient(circle,var(--glow),transparent_68%)] before:blur-[10px] max-lg:w-[min(100%,460px)]"
          >
            <Signal className="w-[42%] text-accent opacity-0 transition-opacity duration-600 group-data-[gl=off]/hero:opacity-100" />
          </div>
          <div className="w-[min(100%,520px)]" data-sculpt-ui>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-4.5 pb-4 max-sm:grid-cols-1 max-sm:gap-2.5">
              <span className="type-label whitespace-nowrap text-accent tabular-nums">
                {d ? `0${active} / 0${departments.length}` : "Five departments"}
              </span>
              <p className="overflow-hidden text-right text-[14.5px] leading-[1.4] text-fg-2 max-sm:text-left" aria-live="polite" data-sculpt-desc>
                <span key={active} className="block">{d ? d.text : "One senior team, one signal."}</span>
              </p>
            </div>
            <ol className="grid grid-cols-5 border-t border-line-2 max-sm:grid-cols-[repeat(5,auto)] max-sm:justify-between max-sm:gap-x-2.5" aria-label="Departments">
              {departments.map((dep, i) => {
                const on = active === i + 1;
                return (
                  <li key={dep.name}>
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
      <div className="wrap flex items-center justify-between pt-7 pb-8 type-label text-muted" data-hero-foot>
        <span className="inline-flex items-center gap-3">
          <i className="size-2 rounded-full bg-accent shadow-[0_0_0_4px_var(--glow)]" />
          Available for select projects
        </span>
        <span className="inline-flex items-center gap-3.5 max-sm:hidden">
          Scroll to explore
          <span className="grid h-8 w-5 justify-items-center rounded-xl pt-1.75 shadow-[inset_0_0_0_1.5px_var(--line-2)]">
            <i className="h-[7px] w-0.5 animate-wheel rounded-[2px] bg-accent" />
          </span>
        </span>
      </div>
    </section>
  );
}
