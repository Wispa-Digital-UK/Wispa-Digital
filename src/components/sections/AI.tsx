"use client";

import { useRef, useState } from "react";
import Marquee from "@/components/Marquee";
import { ButtonLink } from "@/components/site/Button";
import { SectionHead } from "@/components/site/SectionHead";
import { ai } from "@/lib/content";
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type V3 = [number, number, number];

/** Build a neural sphere: points on and inside a sphere, each wired to its nearest neighbours. */
function buildNetwork(surface: number, inner: number) {
  const pts: V3[] = [];
  for (let i = 0; i < surface; i++) {
    const y = 1 - (2 * (i + 0.5)) / surface, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    const k = 0.94 + Math.random() * 0.1;
    pts.push([Math.cos(th) * r * k, y * k, Math.sin(th) * r * k]);
  }
  for (let i = 0; i < inner; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = 0.25 + Math.random() * 0.5, s = Math.sqrt(1 - u * u);
    pts.push([Math.cos(th) * s * r, u * r, Math.sin(th) * s * r]);
  }
  const key = new Set<string>(), edges: Array<[number, number]> = [], adj: number[][] = pts.map(() => []);
  pts.forEach((p, i) => {
    pts.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2] as const)
      .filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 3)
      .forEach(([j]) => {
        const id = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (key.has(id)) return;
        key.add(id); edges.push([i, j]); adj[i].push(edges.length - 1); adj[j].push(edges.length - 1);
      });
  });
  return { pts, edges, adj };
}

/** A turning neural sphere. Sparks fire along its connections; the six capabilities orbit it,
    and the chosen one is fed by a live beam from the part of the network facing it. */
export default function AI() {
  const root = useRef<HTMLElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const userRef = useRef(0);

  const go = (i: number, byUser = false) => {
    if (byUser) userRef.current = performance.now();
    if (i === activeRef.current) return;
    activeRef.current = i;
    setActive(i);
    const panel = panelRef.current;
    if (panel && !reducedMotion()) gsap.fromTo(panel.children, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06 });
  };

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector("#ai-h"));
      batchReveal(el);
      const reduce = reducedMotion();
      const board = boardRef.current!;
      const nodes = Array.from(el.querySelectorAll<HTMLElement>("[data-ai-node]"));
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext("2d")!;
      const small = window.matchMedia("(max-width: 640px)").matches;
      const net = buildNetwork(small ? 150 : 230, small ? 26 : 44);
      const P = net.pts.length;
      const proj = new Float32Array(P * 2), dep = new Float32Array(P), lights = new Float32Array(P); // refreshed each frame

      let w = 0, h = 0, dpr = 1, R = 1, raf = 0, running = false, t = 0, last = performance.now();
      const view = { rx: 0.32, ry: 0, orbit: 0, intro: reduce ? 1 : 0, mx: 0, my: 0 };
      const size = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = board.offsetWidth; h = board.offsetHeight; R = Math.min(w, h) * (small ? 0.24 : 0.25);
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      const CAM = 3.4;
      const rotate = (p: V3, rx: number, ry: number): V3 => {
        const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
        const x = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
        return [x, p[1] * cx - z1 * sx, p[1] * sx + z1 * cx];
      };
      const toScreen = (p: V3, scale = R): [number, number, number] => {
        const f = CAM / (CAM - p[2]);
        return [w / 2 + p[0] * scale * f, h / 2 - p[1] * scale * f, p[2]];
      };

      /* Sparks walk the network edge to edge, like signals between neurons. */
      const sparks = Array.from({ length: small ? 40 : 70 }, () => ({ e: Math.floor(Math.random() * net.edges.length), dir: 1, p: Math.random(), v: 0.6 + Math.random() * 0.9 }));
      const ringPos = (i: number, ringX: number): V3 => {
        const a = (i / nodes.length) * Math.PI * 2 + view.orbit;
        // the orbit lies on a plane tipped toward the viewer
        const p: V3 = [Math.cos(a) * ringX, 0, Math.sin(a) * 1.7];
        return rotate(p, 0.42, 0);
      };

      const draw = () => {
        ctx.clearRect(0, 0, w, h);
        const k = view.intro, cx = w / 2, cy = h / 2;
        const rx = view.rx + view.my * 0.25, ry = view.ry + view.mx * 0.5;
        const ringX = Math.min(1.75, (w / 2 - 74) / R);

        // glow at the core
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.7);
        g.addColorStop(0, `rgba(25,195,204,${0.22 * k})`); g.addColorStop(1, "rgba(25,195,204,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

        // orbit + capability positions
        const ring: Array<[number, number, number]> = [];
        for (let i = 0; i < nodes.length; i++) ring.push(toScreen(ringPos(i, ringX)));
        ctx.lineWidth = 1;
        for (let s = 0; s < 120; s++) {
          const a = (s / 120) * Math.PI * 2;
          const p = rotate([Math.cos(a) * ringX, 0, Math.sin(a) * 1.7], 0.42, 0);
          const [x, y, z] = toScreen(p);
          ctx.fillStyle = `rgba(92,227,223,${(z > 0 ? 0.45 : 0.14) * k})`;
          ctx.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
        }

        // direction from the core to the chosen capability, used to light the facing part of the network
        const act = activeRef.current;
        const ap = ringPos(act, ringX), al = Math.hypot(ap[0], ap[1], ap[2]);
        const ad: V3 = [ap[0] / al, ap[1] / al, ap[2] / al];

        // project points
        for (let i = 0; i < P; i++) {
          const q = rotate(net.pts[i], rx, ry);
          const [x, y, z] = toScreen(q);
          proj[i * 2] = x; proj[i * 2 + 1] = y; dep[i] = z;
          const len = Math.hypot(q[0], q[1], q[2]) || 1;
          lights[i] = Math.max(0, (q[0] * ad[0] + q[1] * ad[1] + q[2] * ad[2]) / len);
        }
        const lit = (i: number) => lights[i];
        const depth = (i: number) => dep[i];

        // edges in three passes: back, front, lit
        const passes: Array<[string, (i: number, j: number) => boolean]> = [
          [`rgba(92,227,223,${0.07 * k})`, (i, j) => depth(i) + depth(j) < 0],
          [`rgba(92,227,223,${0.22 * k})`, (i, j) => depth(i) + depth(j) >= 0 && lit(i) + lit(j) < 1.5],
          [`rgba(170,250,247,${0.6 * k})`, (i, j) => lit(i) + lit(j) >= 1.5],
        ];
        for (const [col, test] of passes) {
          ctx.beginPath();
          for (const [i, j] of net.edges) {
            if (!test(i, j)) continue;
            ctx.moveTo(proj[i * 2], proj[i * 2 + 1]); ctx.lineTo(proj[j * 2], proj[j * 2 + 1]);
          }
          ctx.strokeStyle = col; ctx.stroke();
        }
        // points
        for (let i = 0; i < P; i++) {
          const d = depth(i), l = lit(i);
          const a = (d < 0 ? 0.25 : 0.55 + d * 0.3) + (l > 0.78 ? 0.4 : 0);
          const s = (l > 0.78 ? 2.6 : 1.5) * (1 + d * 0.25);
          ctx.fillStyle = l > 0.78 ? `rgba(210,255,253,${Math.min(1, a) * k})` : `rgba(92,227,223,${a * k})`;
          ctx.fillRect(proj[i * 2] - s / 2, proj[i * 2 + 1] - s / 2, s, s);
        }
        // sparks
        for (const sp of sparks) {
          const [a, b] = net.edges[sp.e];
          const from = sp.dir > 0 ? a : b, to = sp.dir > 0 ? b : a;
          const x1 = proj[from * 2], y1 = proj[from * 2 + 1], x2 = proj[to * 2], y2 = proj[to * 2 + 1];
          const p = sp.p, tail = Math.max(0, p - 0.45);
          ctx.beginPath(); ctx.moveTo(x1 + (x2 - x1) * tail, y1 + (y2 - y1) * tail); ctx.lineTo(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p);
          const d = (depth(from) + depth(to)) / 2;
          ctx.strokeStyle = `rgba(220,255,253,${(d < 0 ? 0.25 : 0.9) * k})`; ctx.lineWidth = 1.4; ctx.stroke();
        }
        ctx.lineWidth = 1;

        // beam from the facing surface to the chosen capability
        const [sx, sy] = toScreen([ad[0], ad[1], ad[2]]);
        const [ex, ey] = ring[act];
        const mx = (sx + ex) / 2 - (ey - sy) * 0.18, my = (sy + ey) / 2 + (ex - sx) * 0.18;
        const at = (p: number) => { const q = 1 - p; return [q * q * sx + 2 * q * p * mx + p * p * ex, q * q * sy + 2 * q * p * my + p * p * ey]; };
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.strokeStyle = `rgba(92,227,223,${0.55 * k})`; ctx.lineWidth = 1.2; ctx.stroke();
        for (let n = 0; n < 3; n++) {
          const head = (t * 0.55 + n / 3) % 1;
          for (let j = 0; j < 9; j++) {
            const p = head - j * 0.02; if (p < 0) break;
            const [x, y] = at(p);
            ctx.beginPath(); ctx.arc(x, y, 2.4 - j * 0.2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(210,255,253,${(1 - j / 9) * Math.sin(head * Math.PI) * k})`; ctx.fill();
          }
        }

        // place the capability pills on the orbit, in depth
        nodes.forEach((n, i) => {
          const [x, y, z] = ring[i];
          const on = i === act;
          const sc = 0.84 + (z + 1.7) / 3.4 * 0.22;
          n.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) scale(${on ? Math.max(1, sc) : sc})`;
          n.style.opacity = String(on ? 1 : (0.42 + (z + 1.7) / 3.4 * 0.58) * k);
          n.style.zIndex = String(z > 0 || on ? 3 : 1);
          n.style.filter = z < -0.2 && !on ? `blur(${Math.min(1.4, -z * 0.9).toFixed(2)}px)` : "none";
        });
      };

      const step = (dt: number) => {
        t += dt;
        view.ry += dt * 0.11;
        view.orbit += dt * 0.05;
        for (const sp of sparks) {
          const [a, b] = net.edges[sp.e];
          const len = Math.hypot(proj[a * 2] - proj[b * 2], proj[a * 2 + 1] - proj[b * 2 + 1]) || 1;
          sp.p += (sp.v * 90 * dt) / len;
          if (sp.p >= 1) {
            const at = sp.dir > 0 ? b : a, opts = net.adj[at].filter((e) => e !== sp.e);
            const e = opts.length ? opts[Math.floor(Math.random() * opts.length)] : sp.e;
            sp.e = e; sp.dir = net.edges[e][0] === at ? 1 : -1; sp.p = 0;
          }
        }
      };
      const loop = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        step(dt); draw();
        if (running) raf = requestAnimationFrame(loop);
      };
      const setRunning = (on: boolean) => {
        on = on && !reduce;
        if (on === running) return;
        running = on;
        if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf);
      };
      size(); draw();
      const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(board);
      const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting && !document.hidden));
      io.observe(board);

      /* Pointer tilts the sphere */
      const tx = gsap.quickTo(view, "mx", { duration: 1.4, ease: "power3" });
      const ty = gsap.quickTo(view, "my", { duration: 1.4, ease: "power3" });
      const onMove = (e: PointerEvent) => { const r = board.getBoundingClientRect(); tx((e.clientX - r.left) / r.width - 0.5); ty((e.clientY - r.top) / r.height - 0.5); };
      const onLeave = () => { tx(0); ty(0); };
      board.addEventListener("pointermove", onMove);
      board.addEventListener("pointerleave", onLeave);

      if (!reduce) gsap.to(view, { intro: 1, duration: 2.2, ease: "power3.out", scrollTrigger: { trigger: board, start: "top 75%", once: true, toggleActions: "play play none none" } });

      /* Auto-advance until the visitor picks one */
      const timer = window.setInterval(() => {
        if (reduce || !running) return;
        if (performance.now() - userRef.current < 12000) return;
        go((activeRef.current + 1) % ai.length);
      }, 4200);

      return () => {
        setRunning(false); ro.disconnect(); io.disconnect(); clearInterval(timer);
        board.removeEventListener("pointermove", onMove); board.removeEventListener("pointerleave", onLeave);
      };
    },
    { scope: root },
  );

  const d = ai[active];
  return (
    <section className="relative overflow-hidden theme-dark bg-canvas text-fg" data-feature id="ai" ref={root} aria-labelledby="ai-h">
      <div
        className="pointer-events-none absolute -top-[20vw] -right-[24vw] size-[70vw] rounded-full bg-[radial-gradient(circle,rgb(25_195_204/0.18),transparent_62%)]"
        aria-hidden="true"
      />
      <div className="wrap relative section-y pb-[clamp(64px,7vw,110px)]">
        <SectionHead n="04" label="Wispa AI · specialist practice" title={<>From AI curiosity to operating <em>advantage.</em></>} titleId="ai-h">
          <p className="type-lead max-w-[30em]" data-reveal>
            We identify where intelligence can create real value, then design and deploy the experience, workflow and governance around it.
          </p>
        </SectionHead>
        <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-stretch gap-[clamp(24px,4vw,64px)] max-lg:grid-cols-[minmax(0,1fr)]">
          <div
            ref={boardRef}
            className="relative min-h-[600px] overflow-hidden rounded-panel bg-canvas-2 bg-[radial-gradient(circle_at_50%_50%,rgb(25_195_204/0.12),transparent_60%)] shadow-[inset_0_0_0_1px_var(--line)] max-sm:min-h-[480px]"
            data-reveal
          >
            <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-hidden="true" />
            <div className="pointer-events-none absolute right-[26px] bottom-[22px] left-[26px] flex justify-between type-label text-[10.5px] text-muted" aria-hidden="true">
              <span className="font-display text-[15px] font-extrabold tracking-[-0.01em] text-fg">W/AI</span>
              <span>Applied intelligence</span>
            </div>
            <div className="absolute inset-0" role="tablist" aria-label="AI capabilities">
              {ai.map((n, i) => {
                const on = i === active;
                return (
                  <button
                    key={n.key}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    aria-controls="ai-detail"
                    data-ai-node
                    className={cn(
                      "absolute top-1/2 left-1/2 inline-flex h-[42px] -translate-1/2 items-center gap-2.5 rounded-full pr-4 pl-2 text-[13.5px] leading-none font-semibold whitespace-nowrap transition-[background,color,box-shadow] duration-400 ease-[ease] will-change-transform max-sm:h-9 max-sm:pr-3 max-sm:pl-1.5 max-sm:text-[12px]",
                      on
                        ? "bg-accent text-accent-ink shadow-[0_10px_40px_rgb(92_227_223/0.35)]"
                        : "bg-surface/88 shadow-[inset_0_0_0_1px_var(--line-2)] hover:shadow-[inset_0_0_0_1px_var(--accent)]",
                    )}
                    onClick={() => go(i, true)}
                  >
                    <i
                      className={cn(
                        "grid size-7 place-items-center rounded-full text-[10.5px] leading-none font-semibold text-accent not-italic max-sm:size-6",
                        on ? "bg-accent-ink" : "bg-surface-2",
                      )}
                    >
                      0{i + 1}
                    </i>
                    <span>{n.short}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col rounded-panel bg-surface p-[clamp(24px,2.6vw,40px)] shadow-[inset_0_0_0_1px_var(--line)]" id="ai-detail" role="tabpanel" data-reveal>
            <div className="flex justify-between border-b border-line pb-5 type-label tracking-[0.18em] text-muted">
              <span className="text-accent">0{active + 1} / 06</span>
              <span>Wispa AI module</span>
            </div>
            <div ref={panelRef}>
              <h3 className="mt-[clamp(32px,4vw,56px)] font-display text-[clamp(30px,2.7vw,44px)] leading-[1.04] font-bold tracking-[-0.04em]">{d.title}</h3>
              <p className="mt-[18px] text-fg-2">{d.text}</p>
              <ul className="mt-[26px]">
                {d.items.map((x) => (
                  <li
                    key={x}
                    className="flex gap-3 border-t border-line py-[13px] text-[15px] before:mt-[9px] before:size-1.5 before:flex-none before:rounded-full before:bg-accent"
                  >
                    {x}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-auto mb-[22px] flex gap-1.5 pt-[30px]">
              {ai.map((_, i) => (
                <i key={i} className={cn("h-0.5 flex-1 transition-colors duration-400 ease-[ease]", i === active ? "bg-accent" : "bg-line-2")} />
              ))}
            </div>
            <ButtonLink href="/contact" label="Explore an AI engagement" size="sm" className="self-start" />
          </div>
        </div>
      </div>
      <Marquee
        className="border-t border-line py-[26px] font-display text-[clamp(22px,2.2vw,34px)] leading-none font-bold tracking-[-0.03em] text-fg-2 uppercase"
        items={["AI strategy", "Custom agents", "Creative pipelines", "Workflow automation", "Knowledge systems", "Rapid prototyping"]}
        speed={44}
      />
    </section>
  );
}
