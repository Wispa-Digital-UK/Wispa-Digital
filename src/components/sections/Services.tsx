"use client";

import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP, splitReveal, batchReveal, reducedMotion } from "@/lib/gsap";
import { services } from "@/lib/content";
import { cn } from "@/lib/utils";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/site/SectionHead";
import { TextLink } from "@/components/site/TextLink";

const TAU = Math.PI * 2;

/* One flow field per discipline. Each returns a direction for a point (u, v) in -1…1 at time t,
   and says where spent lines should be reborn. */
type Field = { dir: (u: number, v: number, r: number, t: number) => number; spawn: () => [number, number] };
const edge = (): [number, number] => { const a = Math.random() * TAU, r = 0.92 + Math.random() * 0.12; return [Math.cos(a) * r, Math.sin(a) * r]; };
const anywhere = (): [number, number] => { const a = Math.random() * TAU, r = Math.sqrt(Math.random()); return [Math.cos(a) * r, Math.sin(a) * r]; };
const FIELDS: Field[] = [
  // Strategy: everything spirals in to one point of focus.
  { dir: (u, v) => Math.atan2(v, u) + Math.PI * 0.5 + 0.62, spawn: edge },
  // Brand: concentric orbits, a mark held in place.
  { dir: (u, v, r) => Math.atan2(v, u) + Math.PI * 0.5 + 0.1 * Math.sin(r * 16), spawn: anywhere },
  // Experience: laminar, guided journeys.
  { dir: (u, v, _r, t) => 0.55 * Math.sin(v * 2.3 + t * 0.25) + 0.22 * Math.sin(u * 3.1 - t * 0.2), spawn: () => { const v = Math.random() * 1.8 - 0.9; return [-Math.sqrt(1 - v * v) - 0.02, v]; } },
  // Growth: momentum outward from a centre.
  { dir: (u, v, r, t) => Math.atan2(v, u) + 0.4 * Math.sin(r * 5 - t * 0.6), spawn: () => { const a = Math.random() * TAU, r = Math.random() * 0.12; return [Math.cos(a) * r, Math.sin(a) * r]; } },
  // Engineering: orthogonal routes, like a circuit.
  { dir: (u, v) => Math.floor(((Math.sin(u * 2.6 + 0.4) + Math.cos(v * 2.2 - 0.3) + Math.sin((u + v) * 1.4)) * 1.4 + 8)) * (Math.PI / 2), spawn: anywhere },
];

/** Generative drawing on the left; the list on the right drives it. On desktop the stage pins and scroll steps through it. */
export default function Services() {
  const root = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const visRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const flow = useRef<{ to: (i: number) => void } | null>(null);
  const pinned = useRef<ScrollTrigger | null>(null);

  /* While pinned, a click scrolls to that discipline's place in the pin so scroll and state agree. */
  const pick = (i: number) => {
    const st = pinned.current;
    if (!st) return go(i);
    const y = st.start + ((st.end - st.start) * i) / (services.length - 1);
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: "smooth" });
  };

  const go = (i: number) => {
    if (i === activeRef.current) return;
    const prev = activeRef.current;
    activeRef.current = i;
    setActive(i);
    flow.current?.to(i);
    const el = root.current;
    if (!el || reducedMotion()) return;
    const dir = i > prev ? 1 : -1;
    gsap.fromTo(el.querySelectorAll("[data-svc-roll]"), { yPercent: 105 * dir }, { yPercent: 0, duration: 1.1, stagger: 0.06 });
  };

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector("#svc-h"));
      batchReveal(el);
      const reduce = reducedMotion();

      /* ── Flow field ── */
      const box = visRef.current!;
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext("2d")!;
      const small = window.matchMedia("(max-width: 1000px)").matches;
      const N = small ? 480 : 900, K = 44; // lines, and points kept per trail
      const tx = new Float32Array(N * K), ty = new Float32Array(N * K); // ring buffer of trail points
      const head = new Uint8Array(N), filled = new Uint8Array(N), life = new Float32Array(N), spd = new Float32Array(N);
      let w = 0, h = 0, s = 1, dpr = 1, raf = 0, running = false, t = 0, last = 0;
      let from = 0, to = 0;
      const mix = { k: 1 };
      let stroke = "92,227,223", alpha = 0.55;
      const colour = () => {
        const v = getComputedStyle(el).getPropertyValue("--accent").trim().replace("#", "");
        const m = v.match(/.{2}/g); if (m) stroke = m.map((x) => parseInt(x, 16)).join(",");
        alpha = 0.5;
      };
      const seed = (i: number, f: Field) => {
        const [u, v] = f.spawn();
        for (let j = 0; j < K; j++) { tx[i * K + j] = u; ty[i * K + j] = v; }
        head[i] = 0; filled[i] = 1; life[i] = 90 + Math.random() * 260; spd[i] = 0.55 + Math.random() * 0.7;
      };
      const size = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = canvas.clientWidth; h = canvas.clientHeight; s = Math.min(w, h) / 2;
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      const advance = () => {
        const fa = FIELDS[from], fb = FIELDS[to], k = mix.k;
        for (let i = 0; i < N; i++) {
          const o = i * K, hd = head[i], u = tx[o + hd], v = ty[o + hd], r = Math.hypot(u, v);
          const a1 = k < 1 ? fa.dir(u, v, r, t) : 0, a2 = fb.dir(u, v, r, t);
          const dx = Math.cos(a1) * (1 - k) + Math.cos(a2) * k, dy = Math.sin(a1) * (1 - k) + Math.sin(a2) * k;
          const len = Math.hypot(dx, dy) || 1, st = (spd[i] * 1.9) / s;
          const nu = u + (dx / len) * st, nv = v + (dy / len) * st;
          const nh = (hd + 1) % K;
          tx[o + nh] = nu; ty[o + nh] = nv; head[i] = nh;
          if (filled[i] < K) filled[i]++;
          if (--life[i] < 0 || nu * nu + nv * nv > 1.12 || (to === 0 && k > 0.6 && Math.hypot(nu, nv) < 0.04)) seed(i, fb);
        }
        t += 1 / 60;
      };
      /* Each trail is drawn in three bands, newest brightest, so tails fade without leaving residue. */
      const BANDS: Array<[number, number, number]> = [[0, 14, 1], [13, 28, 0.5], [27, K - 1, 0.2]];
      const draw = () => {
        ctx.clearRect(0, 0, w, h);
        ctx.lineWidth = 0.85;
        ctx.lineCap = "round";
        for (const [a, b, op] of BANDS) {
          ctx.beginPath();
          for (let i = 0; i < N; i++) {
            const o = i * K, f = filled[i], hd = head[i];
            if (f <= a + 1) continue;
            const end = Math.min(b, f - 1);
            for (let j = a; j <= end; j++) {
              const p = o + ((hd - j + K) % K);
              const X = w / 2 + tx[p] * s, Y = h / 2 + ty[p] * s;
              if (j === a) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
            }
          }
          ctx.strokeStyle = `rgba(${stroke},${alpha * op})`;
          ctx.stroke();
        }
      };
      const step = (frames = 1) => { for (let f = 0; f < frames; f++) advance(); draw(); };
      const loop = (now: number) => {
        const frames = Math.min(3, Math.max(1, Math.round((now - last) / 16.7))); last = now;
        step(frames);
        if (running) raf = requestAnimationFrame(loop);
      };
      const setRunning = (on: boolean) => {
        on = on && !reduce;
        if (on === running) return;
        running = on;
        if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf);
      };
      colour(); size();
      for (let i = 0; i < N; i++) seed(i, FIELDS[0]);
      step(reduce ? 160 : 40);
      flow.current = {
        to: (i) => {
          from = to; to = i;
          mix.k = 0;
          if (reduce) { mix.k = 1; for (let j = 0; j < N; j++) seed(j, FIELDS[i]); step(160); return; }
          gsap.to(mix, { k: 1, duration: 1.8, ease: "power2.inOut" });
          for (let j = 0; j < N; j += 3) seed(j, FIELDS[i]); // a third of the lines start afresh in the new pattern
        },
      };
      const ro = new ResizeObserver(() => { size(); step(30); }); ro.observe(canvas);
      const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting && !document.hidden));
      io.observe(box);

      if (reduce) return () => { ro.disconnect(); io.disconnect(); };
      const mm = gsap.matchMedia();
      /* Desktop: the stage pins and scrolling steps through the five disciplines. */
      mm.add("(min-width: 1001px)", () => {
        const stage = stageRef.current!;
        const bar = barRef.current!;
        const steps = services.length - 1;
        const st = ScrollTrigger.create({
          trigger: stage,
          start: () => `top ${Math.max(90, (window.innerHeight - stage.offsetHeight) / 2 + 30)}px`,
          end: () => `+=${window.innerHeight * 0.62 * steps}`,
          pin: true, anticipatePin: 1, invalidateOnRefresh: true,
          snap: { snapTo: 1 / steps, duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: "power2.inOut" },
          onUpdate: (self) => {
            gsap.set(bar, { scaleX: self.progress });
            go(Math.min(steps, Math.round(self.progress * steps)));
          },
        });
        pinned.current = st;
        return () => { pinned.current = null; };
      });
      return () => { mm.revert(); setRunning(false); ro.disconnect(); io.disconnect(); };
    },
    { scope: root },
  );

  const s = services[active];
  return (
    <section ref={root} id="services" className="relative section-y" aria-labelledby="svc-h">
      <div className="wrap">
        <SectionHead n="03" label="Connected capabilities" titleId="svc-h" title="One partner for the entire digital value chain.">
          <div className="grid justify-items-start gap-5.5" data-reveal>
            <p className="type-lead max-w-[30em]">Bring us a sharp problem or a complex transformation. We build the exact team and system needed to move it forward.</p>
            <TextLink href="/services" label="Explore our services" />
          </div>
        </SectionHead>
        <div ref={stageRef} className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.2fr)] items-start gap-[clamp(32px,5vw,96px)] max-lg:grid-cols-1">
          <div
            ref={visRef}
            aria-hidden="true"
            className="relative aspect-[1/1.04] overflow-hidden rounded-panel bg-surface bg-[radial-gradient(circle_at_50%_46%,var(--glow),transparent_62%)] shadow-[inset_0_0_0_1px_var(--line)] before:absolute before:inset-0 before:bg-[linear-gradient(var(--grid)_1px,transparent_1px),linear-gradient(90deg,var(--grid)_1px,transparent_1px)] before:bg-size-[40px_40px] before:mask-[radial-gradient(circle,#000_30%,transparent_75%)] max-lg:aspect-[1.3] max-lg:w-full max-lg:max-w-[520px] max-lg:justify-self-center"
            data-reveal
          >
            <canvas ref={canvasRef} className="absolute inset-0 size-full mask-[radial-gradient(closest-side_circle_at_50%_50%,#000_70%,transparent_100%)]" />
            <div className="absolute inset-x-7 top-6.5 z-1 flex justify-between type-label text-[10.5px] tracking-[0.18em] text-muted">
              <span>Discipline</span>
              <span>{s.code} / 05</span>
            </div>
            <div className="absolute bottom-6.5 left-7 grid gap-2">
              <span className="block overflow-hidden pb-[0.06em] leading-none">
                <span className="block font-display text-[clamp(64px,7vw,116px)] leading-[0.9] font-extrabold tracking-[-0.065em] text-fg" data-svc-roll>
                  {s.code}
                </span>
              </span>
              <span className="block overflow-hidden pb-[0.06em] leading-none">
                <span className="block pl-[0.2em] type-label tracking-[0.3em] text-accent" data-svc-roll>
                  {s.word}
                </span>
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-0.5 bg-line">
              <i ref={barRef} className="block h-full origin-left bg-accent shadow-[0_0_12px_var(--accent)] [transform:scaleX(0)]" />
            </div>
            <div className="absolute right-7 bottom-7.5 flex gap-2">
              {services.map((item, i) => (
                <i
                  key={item.code}
                  className={cn(
                    "h-1.5 rounded-full transition-[width,background-color] duration-[0.6s,0.4s] ease-[var(--ease-out-expo),ease]",
                    i === active ? "w-6.5 bg-accent" : "w-1.5 bg-line-2",
                  )}
                />
              ))}
            </div>
          </div>
          <ol className="border-t border-line-2">
            {services.map((item, i) => {
              const on = i === active;
              const rise = cn(
                "transition-[opacity,translate] duration-[0.5s,0.7s] ease-[ease,var(--ease-out-expo)]",
                on ? "translate-y-0 opacity-100 delay-200" : "translate-y-3.5 opacity-0",
              );
              return (
                <li key={item.code} className="border-b border-line-2" data-reveal>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`svc-${i}`}
                    onClick={() => pick(i)}
                    className="group grid w-full grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-4 py-[clamp(24px,2.6vw,34px)] text-left max-sm:grid-cols-[40px_minmax(0,1fr)_auto]"
                  >
                    <span className={cn("text-[13px] leading-none font-semibold tracking-[0.08em] transition-colors duration-400", on ? "text-accent" : "text-muted")}>
                      {item.code}
                    </span>
                    <h3
                      className={cn(
                        "font-display text-[clamp(26px,2.5vw,40px)] leading-[1.05] font-semibold tracking-[-0.035em] transition-[color,translate] duration-[0.5s,0.6s] ease-[ease,var(--ease-out-expo)] group-hover:translate-x-2 group-hover:text-fg",
                        on ? "text-fg" : "text-muted",
                      )}
                    >
                      {item.title}
                    </h3>
                    <span
                      className={cn(
                        "grid size-11.5 place-items-center rounded-full transition-[background-color,color,rotate] duration-[0.5s,0.4s,0.6s] ease-[var(--ease-out-expo),ease,var(--ease-out-expo)] [&_svg]:size-[15px]",
                        on ? "rotate-90 bg-accent text-accent-ink" : "text-fg shadow-[inset_0_0_0_1px_var(--line-2)]",
                      )}
                    >
                      <Arrow />
                    </span>
                  </button>
                  <div
                    id={`svc-${i}`}
                    role="region"
                    className={cn("grid transition-[grid-template-rows] duration-800 ease-out-expo", on ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
                  >
                    <div className="min-h-0 overflow-hidden pl-18 max-sm:pl-0">
                      <p className={cn("max-w-[34em] text-fg-2", rise)}>{item.text}</p>
                      <ul className={cn("mt-5.5 mb-8.5 flex flex-wrap gap-2", rise)}>
                        {item.items.map((c) => (
                          <li key={c} className="inline-flex h-8 items-center rounded-full border border-line-2 px-3.5 text-[13.5px] text-fg-2">
                            {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
