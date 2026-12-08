"use client";

import { useRef } from "react";
import { Eyebrow } from "@/components/site/Eyebrow";
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from "@/lib/gsap";
import { principles } from "@/lib/content";
import { cn } from "@/lib/utils";

const RAD = Math.PI / 180;
/* Where the studio is, and where the client list is. */
const PLACES = [
  { name: "Islamabad", lat: 33.68, lon: 73.05 },
  { name: "United Kingdom", lat: 52.41, lon: -1.51 },
];

const tagClasses =
  "absolute rounded-2xl bg-[rgb(13_23_36/0.72)] px-4.5 py-4 text-xs leading-[1.45] font-semibold tracking-[0.14em] uppercase shadow-[inset_0_0_0_1px_var(--line-2)] backdrop-blur-[10px]";

/** A dotted globe that turns with scroll, with a signal travelling Islamabad → UK. */
export default function Studio({ n = "08" }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const visual = useRef<HTMLDivElement>(null);
  const globe = useRef<HTMLCanvasElement>(null);
  const tagA = useRef<HTMLDivElement>(null);
  const tagB = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(title.current);
      batchReveal(el);
      const reduce = reducedMotion();
      const vis = visual.current!;
      const canvas = globe.current!;
      const ctx = canvas.getContext("2d")!;
      const small = window.matchMedia("(max-width: 1000px)").matches;
      const N = small ? 1100 : 2000;
      const lat = new Float32Array(N), lon = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const y = 1 - (2 * (i + 0.5)) / N;
        lat[i] = Math.asin(y); lon[i] = (i * 2.399963) % (Math.PI * 2);
      }
      let w = 0, h = 0, dpr = 1, R = 1, raf = 0, running = false, t = 0, last = performance.now();
      const view = { scroll: 0, intro: reduce ? 1 : 0 };
      const tilt = 0.42;
      const size = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = canvas.clientWidth; h = canvas.clientHeight; R = Math.min(w, h) * (small ? 0.36 : 0.33);
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      /** Project lat/lon (radians) to screen, given the current turn. Returns [x, y, depth]. */
      const proj = (la: number, lo: number, rot: number, lift = 1): [number, number, number] => {
        const x = Math.cos(la) * Math.sin(lo + rot) * lift, y0 = Math.sin(la) * lift, z0 = Math.cos(la) * Math.cos(lo + rot) * lift;
        const y = y0 * Math.cos(tilt) - z0 * Math.sin(tilt), z = y0 * Math.sin(tilt) + z0 * Math.cos(tilt);
        return [w / 2 + x * R, h / 2 - y * R, z];
      };
      const vec = (la: number, lo: number) => [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)];
      const A = vec(PLACES[0].lat * RAD, PLACES[0].lon * RAD), B = vec(PLACES[1].lat * RAD, PLACES[1].lon * RAD);
      const omega = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
      const arcAt = (s: number) => {
        const k1 = Math.sin((1 - s) * omega) / Math.sin(omega), k2 = Math.sin(s * omega) / Math.sin(omega);
        const p = [A[0] * k1 + B[0] * k2, A[1] * k1 + B[1] * k2, A[2] * k1 + B[2] * k2];
        return [Math.asin(p[1]), Math.atan2(p[2], p[0]), 1 + 0.2 * Math.sin(Math.PI * s)] as const;
      };

      const draw = () => {
        ctx.clearRect(0, 0, w, h);
        const rot = -36 * RAD + Math.sin(t * 0.12) * 0.5 + (view.scroll - 0.5) * 1.4;
        const k = view.intro;
        // halo
        const g = ctx.createRadialGradient(w / 2, h / 2, R * 0.2, w / 2, h / 2, R * 1.6);
        g.addColorStop(0, `rgba(25,195,204,${0.16 * k})`); g.addColorStop(1, "rgba(25,195,204,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        // rim
        ctx.beginPath(); ctx.arc(w / 2, h / 2, R, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(92,227,223,${0.22 * k})`; ctx.lineWidth = 1; ctx.stroke();
        // dots, lit from the upper left
        for (let i = 0; i < N; i++) {
          const [x, y, z] = proj(lat[i], lon[i], rot);
          if (z < -0.15) continue;
          const light = Math.max(0, z) * 0.75 + Math.max(0, (w / 2 - x) / R * 0.12 + (h / 2 - y) / R * 0.18);
          const a = (z < 0 ? 0.06 : 0.12 + light * 0.75) * k;
          const sz = z < 0 ? 0.8 : 0.9 + z * 0.9;
          ctx.fillStyle = `rgba(150,236,233,${a})`;
          ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
        }
        // the route: drawn on, then a pulse travels along it
        const drawn = Math.min(1, Math.max(0, k * 1.6 - 0.6));
        const steps = 90;
        ctx.lineWidth = 1.4; ctx.lineCap = "round";
        for (let i = 0; i < steps * drawn; i++) {
          const [la1, lo1, l1] = arcAt(i / steps), [la2, lo2, l2] = arcAt((i + 1) / steps);
          const p1 = proj(la1, lo1, rot, l1), p2 = proj(la2, lo2, rot, l2);
          ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
          ctx.strokeStyle = `rgba(92,227,223,${p1[2] > -0.1 ? 0.75 : 0.18})`; ctx.stroke();
        }
        if (drawn >= 1) {
          const head = (t * 0.22) % 1;
          for (let j = 0; j < 14; j++) {
            const s = head - j * 0.012; if (s < 0) break;
            const [la, lo, l] = arcAt(s); const [x, y] = proj(la, lo, rot, l);
            ctx.beginPath(); ctx.arc(x, y, 2.6 - j * 0.15, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(220,255,253,${(1 - j / 14) * 0.9})`; ctx.fill();
          }
        }
        // places
        ctx.font = "600 11px DM Sans, system-ui, sans-serif";
        PLACES.forEach((p, i) => {
          const [x, y, z] = proj(p.lat * RAD, p.lon * RAD, rot);
          if (z < 0) return;
          const pulse = (t * 0.6 + i * 0.5) % 1;
          ctx.beginPath(); ctx.arc(x, y, 4 + pulse * 16, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(92,227,223,${(1 - pulse) * 0.6 * k})`; ctx.lineWidth = 1; ctx.stroke();
          ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fillStyle = `rgba(92,227,223,${k})`; ctx.fill();
          ctx.fillStyle = `rgba(237,244,246,${0.9 * k})`;
          ctx.textAlign = i === 0 ? "left" : "right";
          ctx.fillText(p.name.toUpperCase(), x + (i === 0 ? 12 : -12), y - 10);
        });
      };
      const loop = (now: number) => {
        t += Math.min((now - last) / 1000, 0.05); last = now;
        draw();
        if (running) raf = requestAnimationFrame(loop);
      };
      const setRunning = (on: boolean) => {
        on = on && !reduce;
        if (on === running) return;
        running = on;
        if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf);
      };
      size(); draw();
      const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(canvas);
      const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting && !document.hidden));
      io.observe(vis);

      if (!reduce) {
        const st = { trigger: el, start: "top bottom", end: "bottom top", scrub: true };
        gsap.to(view, { intro: 1, duration: 2.4, ease: "power3.out", scrollTrigger: { trigger: vis, start: "top 70%", once: true, toggleActions: "play play none none" } });
        gsap.to(view, { scroll: 1, ease: "none", scrollTrigger: st });
        gsap.fromTo(tagA.current, { y: 60 }, { y: -60, ease: "none", scrollTrigger: st });
        gsap.fromTo(tagB.current, { y: -40 }, { y: 70, ease: "none", scrollTrigger: st });
        gsap.from(list.current!.children, { autoAlpha: 0, x: -30, stagger: 0.1, duration: 1.2, scrollTrigger: { trigger: list.current, start: "top 85%", once: true, toggleActions: "play play none none" } });
      }
      return () => { setRunning(false); ro.disconnect(); io.disconnect(); };
    },
    { scope: root },
  );


  return (
    <section className="grid grid-cols-2 overflow-hidden theme-dark bg-canvas text-fg max-lg:grid-cols-1" data-feature id="studio" ref={root} aria-labelledby="studio-h">
      <div
        className="relative min-h-190 overflow-hidden bg-[linear-gradient(var(--grid)_1px,transparent_1px),linear-gradient(90deg,var(--grid)_1px,transparent_1px)] bg-size-[48px_48px] max-lg:min-h-130"
        aria-hidden="true"
        ref={visual}
      >
        <canvas className="absolute inset-0 size-full" ref={globe} />
        <div className={cn(tagClasses, "bottom-[14%] left-[8%]")} ref={tagA}>
          Islamabad<b className="block text-accent">Worldwide</b>
        </div>
        <div className={cn(tagClasses, "top-[16%] right-[7%]")} ref={tagB}>
          <strong className="block font-display text-[34px] leading-none font-extrabold tracking-[-0.04em] text-accent">05</strong>Disciplines
          <br />
          one team
        </div>
      </div>
      <div className="relative section-y self-center px-[clamp(24px,5vw,96px)]">
        <Eyebrow n={n} data-reveal>
          The studio
        </Eyebrow>
        <h2 className="my-7 type-h2" id="studio-h" ref={title}>
          Senior minds. Close collaboration. <em>No relay race.</em>
        </h2>
        <p className="max-w-[32em] type-lead" data-reveal>
          The people in the room are the people doing the work. We assemble a focused senior team around the challenge and keep strategy connected to every decision through launch.
        </p>
        <ol className="mt-12" ref={list}>
          {principles.map((p, i) => (
            <li key={p} className="flex gap-5.5 border-t border-line py-4 text-[16px] text-fg-2">
              <b className="text-xs leading-[2] font-semibold text-accent">0{i + 1}</b>
              {p}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
