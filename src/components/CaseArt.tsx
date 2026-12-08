"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/* Generative pieces for the case studies. Each one shows what the work does rather than imitating
   a screenshot: a catalogue organising itself into a connected system, modular sofas rebuilding
   themselves in 3D, product data turning into finished, checked assets. All follow the pointer. */

export type CaseKind = "fis" | "sd" | "engine";
type Ptr = { x: number; y: number }; // pointer, -0.5…0.5, smoothed
type Draw = (ctx: CanvasRenderingContext2D, t: number, ptr: Ptr) => void;
type Fonts = { display: string; body: string };

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const outBack = (x: number) => { const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rgb = (h: string) => { const m = h.replace("#", "").match(/.{2}/g)!; return m.map((x) => parseInt(x, 16)); };
const mixRgb = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));
const css = (c: number[], a = 1, mul = 1) => `rgba(${Math.round(c[0] * mul)},${Math.round(c[1] * mul)},${Math.round(c[2] * mul)},${a})`;

function label(ctx: CanvasRenderingContext2D, f: Fonts, text: string, x: number, y: number, colour: string, align: CanvasTextAlign = "left", size = 10.5) {
  ctx.font = `600 ${size}px ${f.body}`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(text.toUpperCase().split("").join("  "), x, y);
}
function footer(ctx: CanvasRenderingContext2D, f: Fonts, w: number, h: number, left: string, right: string, k: number) {
  label(ctx, f, left, 28, h - 30, "rgba(237,244,246,0.6)");
  label(ctx, f, right, w - 28, h - 30, "#8cefeb", "right");
  ctx.fillStyle = "rgba(237,244,246,0.12)"; ctx.fillRect(28, h - 20, w - 56, 1);
  ctx.fillStyle = "#5ce3df"; ctx.fillRect(28, h - 20, (w - 56) * k, 1);
}

/* A small camera: yaw around the vertical axis, pitch to look down, optional perspective. */
function camera(cx: number, cy: number, F: number, dist = Infinity) {
  let ca = 1, sa = 0, cp = 1, sp = 0;
  return {
    set(yaw: number, pitch: number) { ca = Math.cos(yaw); sa = Math.sin(yaw); cp = Math.cos(pitch); sp = Math.sin(pitch); },
    /* → [screen x, screen y, depth (bigger is nearer), scale] */
    p(x: number, y: number, z: number): [number, number, number, number] {
      const X = x * ca - z * sa, Z = x * sa + z * ca;
      const depth = Z * cp + y * sp;
      const s = dist === Infinity ? F : F / (dist - depth);
      return [cx + X * s, cy + (Z * sp - y * cp) * s, depth, s];
    },
    /* Is a side face with this outward normal (in the ground plane) facing the camera? And how lit is it? */
    face(nx: number, nz: number): [boolean, number] { const X = nx * ca - nz * sa, Z = nx * sa + nz * ca; return [Z > 0.001, 0.62 + 0.22 * -X]; },
  };
}

/* ───────── Furniture Instore: catalogue → collections → connected content system ───────── */
const TONES = ["#eef8f7", "#a7f2ee", "#3fd0d5", "#13909b", "#24525c"].map(rgb);
const COLL = ["#8cefeb", "#2fc9cf", "#138f99", "#d9f3f1"].map(rgb);
const COLL_NAMES = ["Living", "Dining", "Bedroom", "Outdoor"];

function catalogue(w: number, h: number, f: Fonts): Draw {
  const wide = w > 560;
  const cols = wide ? 8 : 6, rows = wide ? 6 : 5, n = cols * rows, bands = cols / 2;
  const G = 1.24, Wd = cols * G, Dp = rows * G;
  const DIST = 17;
  const F = DIST * Math.min((0.42 * w) / (Wd / 2), (0.74 * h) / (Dp * 0.82 + 4.6 * 0.57 + 1.6));
  const cam = camera(w / 2, h * 0.63, F, DIST);
  const R = (a: number) => Math.random() * a;
  const tiles = Array.from({ length: n }, (_, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = (col - (cols - 1) / 2) * G, z = (row - (rows - 1) / 2) * G;
    return {
      col, row, x, z, band: Math.floor(col / 2),
      tone: [0, 0, 1, 1, 2, 2, 2, 3, 3, 4][Math.floor(R(10))], prod: Math.random() < 0.55,
      sx: (R(1) - 0.5) * Wd * 1.7, sy: 3.5 + R(5), sz: -Dp / 2 - R(5) + R(3), st: (R(1) - 0.5) * 5,
      d: Math.hypot(x, z) / Math.hypot(Wd, Dp) * 2, fall: R(0.6),
    };
  });
  const hero = Array.from({ length: bands }, (_, b) => b * 2 + (b % 2) + cols * (1 + (b % 3)));
  const hubs = Array.from({ length: bands }, (_, b) => ({ x: ((b * 2 + 0.5) - (cols - 1) / 2) * G, y: 2.6, z: -Dp / 2 - 0.4 }));
  const top = { x: 0, y: 4.5, z: -Dp / 2 - 1.1 };
  const P = 12.5;

  /* Draw a tile's face mapped onto its (slightly perspective) quad with an affine transform. */
  const tile = (ctx: CanvasRenderingContext2D, x: number, y: number, z: number, th: number, a: number, front: number[], back: number[], prod: boolean, glow: number) => {
    const c = Math.cos(th), s = Math.sin(th), hs = 0.5;
    const p0 = cam.p(x - hs * c, y - hs * s, z - hs), p1 = cam.p(x + hs * c, y + hs * s, z - hs), p3 = cam.p(x - hs * c, y - hs * s, z + hs);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.transform(p1[0] - p0[0], p1[1] - p0[1], p3[0] - p0[0], p3[1] - p0[1], p0[0], p0[1]);
    const up = c >= 0;
    const col = up ? front : back;
    const shade = 0.72 + 0.28 * Math.abs(c);
    if (glow > 0.02) { ctx.shadowColor = `rgba(92,227,223,${0.8 * glow})`; ctx.shadowBlur = 30 * glow; }
    ctx.fillStyle = css(col, 1, shade);
    ctx.beginPath(); ctx.roundRect(0, 0, 1, 1, 0.16); ctx.fill();
    ctx.shadowColor = "transparent";
    if (up && prod) {
      // sofa silhouette, drawn in tile units
      ctx.fillStyle = col[0] > 160 ? "rgba(6,30,38,0.5)" : "rgba(234,246,245,0.72)";
      ctx.beginPath(); ctx.roundRect(0.2, 0.34, 0.6, 0.18, 0.06); ctx.fill();
      ctx.beginPath(); ctx.roundRect(0.14, 0.44, 0.12, 0.22, 0.04); ctx.roundRect(0.74, 0.44, 0.12, 0.22, 0.04); ctx.fill();
      ctx.beginPath(); ctx.roundRect(0.26, 0.52, 0.48, 0.12, 0.03); ctx.fill();
    } else if (!up) {
      ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(0.14, 0.78, 0.36, 0.06);
    }
    ctx.restore();
  };

  return (ctx, t, ptr) => {
    const T = t % P;
    ctx.clearRect(0, 0, w, h);
    cam.set(-0.2 * Math.sin(t * 0.21) + ptr.x * 0.5, 0.96 + ptr.y * 0.16);
    const phase = T < 2.4 ? "Catalogue" : T < 4.6 ? "Collections" : T < 7.6 ? "Connected" : T < 10.4 ? "Campaigns" : "Next season";

    // floor: a soft pool of light and a dot grid
    const [fx, fy, , fs] = cam.p(0, 0, 0);
    const pool = ctx.createRadialGradient(fx, fy, 0, fx, fy, fs * Wd * 0.75);
    pool.addColorStop(0, "rgba(92,227,223,0.14)"); pool.addColorStop(1, "rgba(92,227,223,0)");
    ctx.fillStyle = pool; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(156,220,226,0.22)";
    for (let gx = -cols / 2 - 1; gx <= cols / 2 + 1; gx++) for (let gz = -rows / 2 - 1; gz <= rows / 2 + 1; gz++) {
      const [px, py, , ps] = cam.p(gx * G, 0, gz * G); ctx.fillRect(px - ps * 0.02, py - ps * 0.02, ps * 0.04, ps * 0.04);
    }

    const dissolve = (i: number) => inOut(clamp((T - 10.6 - tiles[i].fall) / 1.2));
    const states = tiles.map((tl, i) => {
      const k = outExpo(clamp((T - tl.d * 0.9) / 1.5));
      const x = lerp(tl.sx, tl.x, k), z = lerp(tl.sz, tl.z, k);
      let y = lerp(tl.sy, 0, k), th = lerp(tl.st, 0, k);
      let a = clamp(k * 2.5);
      th += inOut(clamp((T - 2.5 - tl.col * 0.12 - tl.row * 0.04) / 0.75)) * Math.PI; // flip to its collection colour
      let glow = 0;
      const hi = hero.indexOf(i);
      if (hi >= 0) {
        const lk = inOut(clamp((T - 7.7 - hi * 0.18) / 0.9)) * (1 - inOut(clamp((T - 10.1) / 0.6)));
        y += lk * 1.5; th -= lk * Math.PI; glow = lk;
      }
      const dk = dissolve(i);
      y -= dk * 2.6; a *= 1 - dk;
      return { i, x, y, z, th, a, glow, depth: cam.p(x, y, z)[2] };
    });
    states.sort((A, B) => A.depth - B.depth).forEach((s) => {
      const tl = tiles[s.i];
      if (s.a > 0.01) tile(ctx, s.x, s.y, s.z, s.th, s.a, TONES[tl.tone], COLL[tl.band % COLL.length], tl.prod, s.glow);
    });

    // connections: every tile to its collection hub, hubs to the campaign node
    const live = clamp((T - 4.6) / 0.4) * (1 - clamp((T - 10.6) / 0.8));
    if (live > 0) {
      ctx.lineWidth = 1;
      tiles.forEach((tl, i) => {
        const lk = outExpo(clamp((T - 4.7 - tl.row * 0.09 - (tl.col % 2) * 0.05) / 1));
        if (lk <= 0) return;
        const st = states.find((s) => s.i === i)!;
        const hb = hubs[tl.band];
        const [ax, ay] = cam.p(st.x, st.y + 0.02, st.z), [bx, by] = cam.p(lerp(st.x, hb.x, lk), lerp(st.y, hb.y, lk), lerp(st.z, hb.z, lk));
        ctx.strokeStyle = `rgba(140,239,235,${0.2 * live})`;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        if (lk > 0.99 && i % 3 === 0) {
          const q = (t * 0.6 + i * 0.137) % 1;
          ctx.fillStyle = `rgba(200,255,252,${Math.sin(q * Math.PI) * live})`;
          ctx.beginPath(); ctx.arc(lerp(ax, bx, q), lerp(ay, by, q), 1.6, 0, TAU); ctx.fill();
        }
      });
      const [tx, ty, , ts] = cam.p(top.x, top.y, top.z);
      hubs.forEach((hb, b) => {
        const hk = outExpo(clamp((T - 5.6 - b * 0.12) / 0.8)) * live;
        const [hx, hy] = cam.p(hb.x, hb.y, hb.z);
        if (hk > 0) {
          ctx.strokeStyle = `rgba(92,227,223,${0.45 * hk})`; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(lerp(hx, tx, hk), lerp(hy, ty, hk)); ctx.stroke();
          const q = (t * 0.5 + b * 0.25) % 1;
          ctx.fillStyle = `rgba(200,255,252,${Math.sin(q * Math.PI) * hk})`;
          ctx.beginPath(); ctx.arc(lerp(hx, tx, q), lerp(hy, ty, q), 2.2, 0, TAU); ctx.fill();
        }
        const pop = outBack(clamp((T - 5 - b * 0.1) / 0.6)) * live;
        if (pop > 0) {
          ctx.fillStyle = css(COLL[b % COLL.length], 1); ctx.beginPath(); ctx.arc(hx, hy, 5 * pop, 0, TAU); ctx.fill();
          ctx.strokeStyle = `rgba(140,239,235,${0.4 * pop})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(hx, hy, 11 * pop, 0, TAU); ctx.stroke();
          label(ctx, f, COLL_NAMES[b % COLL_NAMES.length], hx, hy - 18, `rgba(237,244,246,${0.85 * clamp(pop)})`, "center", 9.5);
        }
      });
      const tp = outBack(clamp((T - 6.2) / 0.7)) * live;
      if (tp > 0) {
        const halo = ctx.createRadialGradient(tx, ty, 0, tx, ty, 60 * tp);
        halo.addColorStop(0, "rgba(92,227,223,0.35)"); halo.addColorStop(1, "rgba(92,227,223,0)");
        ctx.fillStyle = halo; ctx.fillRect(tx - 70, ty - 70, 140, 140);
        ctx.fillStyle = "#5ce3df"; ctx.beginPath(); ctx.arc(tx, ty, 8 * tp, 0, TAU); ctx.fill();
        for (let r = 0; r < 2; r++) {
          const q = (t * 0.7 + r * 0.5) % 1;
          ctx.strokeStyle = `rgba(92,227,223,${(1 - q) * 0.6 * tp})`; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(tx, ty, 10 + q * 34, 0, TAU); ctx.stroke();
        }
        // channels the system publishes to, orbiting it
        const ck = outBack(clamp((T - 7.6) / 0.8)) * live;
        if (ck > 0) ["Web", "Social", "Email", "Ads"].forEach((c, j) => {
          const a = t * 0.5 + (j * TAU) / 4;
          const ox = tx + Math.cos(a) * ts * 2.6 * ck, oy = ty + Math.sin(a) * ts * 0.9 * ck;
          ctx.font = `600 10px ${f.body}`;
          const tw = ctx.measureText(c.toUpperCase()).width + 18;
          ctx.globalAlpha = clamp(ck) * (0.55 + 0.45 * (Math.sin(a) * 0.5 + 0.5));
          ctx.fillStyle = "rgba(6,24,32,0.9)"; ctx.strokeStyle = "rgba(92,227,223,0.6)";
          ctx.beginPath(); ctx.roundRect(ox - tw / 2, oy - 11, tw, 22, 11); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#c8fffc"; ctx.textAlign = "center"; ctx.fillText(c.toUpperCase(), ox, oy + 3.5);
          ctx.globalAlpha = 1;
        });
        // the node's name sits on a plate above everything orbiting it
        ctx.font = `600 10px ${f.body}`;
        const lw = ctx.measureText("CONTENT SYSTEM").width + 34;
        ctx.globalAlpha = clamp(tp);
        ctx.fillStyle = "rgba(4,16,24,0.85)"; ctx.beginPath(); ctx.roundRect(tx - lw / 2, ty - 46, lw, 22, 11); ctx.fill();
        label(ctx, f, "Content system", tx, ty - 31, "#edf4f6", "center", 10);
        ctx.globalAlpha = 1;
      }
    }
    footer(ctx, f, w, h, "Furniture Instore", phase, T / P);
  };
}

/* ───────── Sofa Direct: modular sofas rebuilding themselves, in 3D ───────── */
type M = { x: number; y: number; w: number; h: number; b: [number, number, number, number]; a: number };
const mod = (x: number, y: number, w = 1, h = 1, b: [number, number, number, number] = [1, 0, 0, 0]): M => ({ x, y, w, h, b, a: 1 });
const arm = (x: number, y: number, w = 0.32, h = 1): M => ({ x, y, w, h, b: [0, 0, 0, 0], a: 1 });
const CONFIGS: Array<{ name: string; code: string; m: Array<M | null> }> = [
  { name: "Three seater", code: "3S", m: [arm(0, 0), mod(0.32, 0), mod(1.32, 0), mod(2.32, 0), arm(3.32, 0), null, null, null] },
  { name: "Corner group", code: "2C2", m: [arm(0, 0), mod(0.32, 0), mod(1.32, 0), mod(2.32, 0, 1, 1, [1, 1, 0, 0]), mod(2.32, 1, 1, 1, [0, 1, 0, 0]), mod(2.32, 2, 1, 1, [0, 1, 0, 0]), arm(2.32, 3, 1, 0.32), null] },
  { name: "Chaise", code: "3C1", m: [arm(0, 0), mod(0.32, 0), mod(1.32, 0), mod(2.32, 0, 1.08, 1.95), null, null, null, null] },
  { name: "U-shape", code: "U4", m: [mod(0, 0, 1, 1, [1, 0, 0, 1]), mod(1, 0), mod(2, 0), mod(3, 0, 1, 1, [1, 1, 0, 0]), mod(0, 1, 1, 1, [0, 0, 0, 1]), mod(3, 1, 1, 1, [0, 1, 0, 0]), arm(0, 2, 1, 0.32), arm(3, 2, 1, 0.32)] },
];
const FABRICS = [["#d6cbbd", "#b0a291"], ["#a6ad96", "#818972"], ["#c69c86", "#9d7561"], ["#9aa5ae", "#737e88"]].map((p) => p.map(rgb));
const isArm = (m: M) => (m.a > 0 && Math.min(m.w, m.h) < 0.5 ? 1 : 0);

function modular(w: number, h: number, f: Fonts): Draw {
  const U = Math.min(w * 0.135, h * 0.17);
  const cam = camera(w / 2, h * 0.52, U);
  const layouts = CONFIGS.map((c) => {
    const real = c.m.filter(Boolean) as M[];
    const minX = Math.min(...real.map((m) => m.x)), maxX = Math.max(...real.map((m) => m.x + m.w));
    const minY = Math.min(...real.map((m) => m.y)), maxY = Math.max(...real.map((m) => m.y + m.h));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    return c.m.map((m) => (m ? { ...m, x: m.x - cx, y: m.y - cy } : { x: -0.1, y: -0.1, w: 0.2, h: 0.2, b: [0, 0, 0, 0] as [number, number, number, number], a: 0 }));
  });
  const HOLD = 3.6, MOVE = 1.4, P = CONFIGS.length * HOLD;
  type Box = { x: number; z: number; w: number; d: number; y: number; hgt: number; top: number[]; side: number[]; a: number; depth: number };

  const drawBox = (ctx: CanvasRenderingContext2D, b: Box) => {
    const X0 = b.x, X1 = b.x + b.w, Z0 = b.z, Z1 = b.z + b.d, Y0 = b.y, Y1 = b.y + b.hgt;
    ctx.globalAlpha = b.a;
    const sides: Array<[number, number, Array<[number, number]>]> = [
      [1, 0, [[X1, Z0], [X1, Z1]]], [-1, 0, [[X0, Z1], [X0, Z0]]], [0, 1, [[X1, Z1], [X0, Z1]]], [0, -1, [[X0, Z0], [X1, Z0]]],
    ];
    sides.forEach(([nx, nz, e]) => {
      const [vis, lit] = cam.face(nx, nz);
      if (!vis) return;
      const q = [cam.p(e[0][0], Y0, e[0][1]), cam.p(e[1][0], Y0, e[1][1]), cam.p(e[1][0], Y1, e[1][1]), cam.p(e[0][0], Y1, e[0][1])];
      ctx.fillStyle = css(b.side, 1, lit);
      ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
    });
    const tq = [cam.p(X0, Y1, Z0), cam.p(X1, Y1, Z0), cam.p(X1, Y1, Z1), cam.p(X0, Y1, Z1)];
    const g = ctx.createLinearGradient(tq[0][0], tq[0][1], tq[2][0], tq[2][1]);
    g.addColorStop(0, css(b.top, 1, 1.08)); g.addColorStop(1, css(b.top, 1, 0.94));
    ctx.fillStyle = g;
    ctx.beginPath(); tq.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.globalAlpha = 1;
  };

  return (ctx, t, ptr) => {
    const T = t % P, ci = Math.floor(T / HOLD), local = T - ci * HOLD, prev = (ci + CONFIGS.length - 1) % CONFIGS.length;
    ctx.clearRect(0, 0, w, h);
    cam.set(-0.62 + 0.26 * Math.sin(t * 0.19) + ptr.x * 0.7, 0.6 + ptr.y * 0.14);

    // floor
    const [fx, fy] = cam.p(0, 0, 0);
    const pool = ctx.createRadialGradient(fx, fy, 0, fx, fy, U * 3.6);
    pool.addColorStop(0, "rgba(255,240,225,0.12)"); pool.addColorStop(1, "rgba(255,240,225,0)");
    ctx.fillStyle = pool; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(237,244,246,0.06)"; ctx.lineWidth = 1;
    for (let g = -3; g <= 3; g++) {
      let [a1, b1] = cam.p(g, 0, -3), [a2, b2] = cam.p(g, 0, 3);
      ctx.beginPath(); ctx.moveTo(a1, b1); ctx.lineTo(a2, b2); ctx.stroke();
      [a1, b1] = cam.p(-3, 0, g); [a2, b2] = cam.p(3, 0, g);
      ctx.beginPath(); ctx.moveTo(a1, b1); ctx.lineTo(a2, b2); ctx.stroke();
    }

    const boxes: Box[] = [];
    const shadows: Array<{ m: M; lift: number }> = [];
    for (let i = 0; i < 8; i++) {
      const A = layouts[prev][i] as M, B = layouts[ci][i] as M;
      const k = inOut(clamp((local - i * 0.07) / MOVE));
      const m: M = { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), w: lerp(A.w, B.w, k), h: lerp(A.h, B.h, k), a: lerp(A.a, B.a, k), b: A.b.map((v, j) => lerp(v, B.b[j], k)) as M["b"] };
      if (m.a < 0.02) continue;
      const moving = Math.abs(A.x - B.x) + Math.abs(A.y - B.y) + Math.abs(A.w - B.w) + Math.abs(A.h - B.h) > 0.01;
      const lift = moving ? Math.sin(k * Math.PI) * 0.55 : 0;
      // fabric changes as a wave travelling across the set
      const fk = outExpo(clamp((local - 0.5 - (m.x + 2.5) * 0.14) / 0.9));
      const fab = mixRgb(FABRICS[prev][0], FABRICS[ci][0], fk), back = mixRgb(FABRICS[prev][1], FABRICS[ci][1], fk);
      const armK = lerp(isArm(A), isArm(B), k);
      const gap = 0.025, x = m.x + gap, z = m.y + gap, mw = m.w - gap * 2, md = m.h - gap * 2;
      shadows.push({ m: { ...m, x, y: z, w: mw, h: md }, lift });
      const base = 0.06 + lift;
      const add = (bx: number, bz: number, bw: number, bd: number, y: number, hh: number, top: number[], side: number[]) => {
        if (bw <= 0.01 || bd <= 0.01 || hh <= 0.005) return;
        boxes.push({ x: bx, z: bz, w: bw, d: bd, y, hgt: hh, top, side, a: m.a, depth: cam.p(bx + bw / 2, y + hh / 2, bz + bd / 2)[2] });
      };
      if (armK > 0.5) { add(x, z, mw, md, base, 0.6, back, back); continue; }
      add(x, z, mw, md, base, 0.3, back, back); // plinth
      const bt = 0.24;
      const inL = m.b[3] * bt, inR = m.b[1] * bt, inT = m.b[0] * bt;
      add(x + inL + 0.03, z + inT + 0.03, mw - inL - inR - 0.06, md - inT - 0.06, base + 0.3, 0.13, fab, mixRgb(fab, back, 0.4)); // seat cushion
      const bh = 0.42;
      if (m.b[0] > 0.01) add(x, z, mw, bt, base + 0.3, bh * m.b[0], back, back);
      if (m.b[1] > 0.01) add(x + mw - bt, z, bt, md, base + 0.3, bh * m.b[1], back, back);
      if (m.b[3] > 0.01) add(x, z, bt, md, base + 0.3, bh * m.b[3], back, back);
    }
    // contact shadows on the floor, softer as a module lifts
    shadows.forEach(({ m, lift }) => {
      const q = [cam.p(m.x, 0, m.y), cam.p(m.x + m.w, 0, m.y), cam.p(m.x + m.w, 0, m.y + m.h), cam.p(m.x, 0, m.y + m.h)];
      ctx.save();
      ctx.globalAlpha = m.a * (0.55 - lift * 0.6);
      ctx.filter = `blur(${6 + lift * 22}px)`;
      ctx.fillStyle = "#000";
      ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    boxes.sort((a, b) => a.depth - b.depth).forEach((b) => drawBox(ctx, b));

    // caption + swatches
    const c = CONFIGS[ci];
    label(ctx, f, "Build your set", 28, 40, "rgba(237,244,246,0.55)");
    label(ctx, f, `Module ${String(ci + 1).padStart(2, "0")} / 04`, w - 28, 40, "rgba(237,244,246,0.4)", "right");
    const ty = h - 34, rise = outExpo(clamp(local / 0.8));
    ctx.save();
    ctx.beginPath(); ctx.rect(0, ty - 40, w, 48); ctx.clip();
    ctx.font = `700 ${Math.round(Math.min(30, w * 0.045))}px ${f.display}`;
    ctx.textAlign = "left"; ctx.fillStyle = "rgba(237,244,246,0.95)";
    ctx.fillText(c.name, 28, ty + (1 - rise) * 40);
    ctx.restore();
    label(ctx, f, `Sofa Direct · ${c.code}`, 28, h - 70, "rgba(206,214,200,0.75)");
    FABRICS.forEach((fab, i) => {
      const x = w - 28 - (FABRICS.length - 1 - i) * 30, y = h - 42;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fillStyle = css(fab[0]); ctx.fill();
      if (i === ci) { ctx.beginPath(); ctx.arc(x, y, 13.5, 0, TAU); ctx.strokeStyle = "rgba(237,244,246,0.85)"; ctx.lineWidth = 1.2; ctx.stroke(); }
    });
  };
}

/* ───────── Wispa AI Production Studio: product data → engine → checked assets ───────── */
function pipeline(w: number, h: number, f: Fonts): Draw {
  const narrow = w < 560;
  const cx = w * (narrow ? 0.3 : 0.36), cy = h * 0.44, R = Math.min(w, h) * (narrow ? 0.15 : 0.16);
  // a sphere of points, each joined to its nearest neighbours
  const N = 110, pts: number[][] = [];
  for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963; pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  const edges: Array<[number, number]> = [];
  pts.forEach((p, i) => {
    pts.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2]).sort((a, b) => a[1] - b[1]).slice(1, 4).forEach(([j]) => { if (i < j) edges.push([i, j]); });
  });
  // output frames, 2 × 2 on the right
  const fx0 = w * (narrow ? 0.6 : 0.66), fx1 = w - 28, fy0 = h * 0.15, fy1 = h * 0.76;
  const gap = 12, vgap = 34, fw = (fx1 - fx0 - gap) / 2, fh = (fy1 - fy0 - vgap) / 2;
  const frames = ["Static", "Carousel", "Video", "Ad"].map((name, i) => ({ name, x: fx0 + (i % 2) * (fw + gap), y: fy0 + Math.floor(i / 2) * (fh + vgap) }));
  const CYCLE = 6.4, STEP = CYCLE / 4;
  const x0 = w * 0.05;
  const inY = [-0.9, 0, 0.9].map((k) => cy + k * R * 1.05);
  const inPath = (lane: number, p: number): [number, number] => { const q = 1 - p, bx = cx - R * 2.1, ex = cx - R * 1.02; return [q * q * x0 + 2 * q * p * bx + p * p * ex, q * q * inY[lane] + 2 * q * p * inY[lane] + p * p * cy]; };
  const SPAWN = 0.6, TRAVEL = 2;
  const sparks: Array<{ a: number; r: number; v: number; life: number }> = [];
  let lastT = 0, lastSpawn = -1;

  const art = (ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, ww: number, hh: number, t: number) => {
    const g = ctx.createLinearGradient(x, y, x + ww, y + hh);
    const hue = [["#0f5f6c", "#5ce3df"], ["#1b3d58", "#8cefeb"], ["#0c3f4a", "#2fc9cf"], ["#173e4e", "#a7f2ee"]][kind];
    g.addColorStop(0, hue[0]); g.addColorStop(1, hue[1]);
    ctx.fillStyle = g; ctx.fillRect(x, y, ww, hh);
    ctx.fillStyle = "rgba(4,19,31,0.55)";
    if (kind === 0 || kind === 3) {
      const u = Math.min(ww, hh) / 100, sx = x + ww / 2, sy = y + hh * (kind === 3 ? 0.42 : 0.56);
      ctx.beginPath(); ctx.roundRect(sx - 34 * u, sy - 12 * u, 68 * u, 18 * u, 5 * u); ctx.roundRect(sx - 42 * u, sy - 2 * u, 14 * u, 22 * u, 4 * u); ctx.roundRect(sx + 28 * u, sy - 2 * u, 14 * u, 22 * u, 4 * u); ctx.roundRect(sx - 28 * u, sy + 6 * u, 56 * u, 12 * u, 3 * u); ctx.fill();
      if (kind === 3) { ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(x + 10, y + hh - 26, ww * 0.42, 5); ctx.beginPath(); ctx.roundRect(x + ww - 52, y + hh - 30, 42, 16, 8); ctx.fill(); }
    } else if (kind === 1) {
      const pw = (ww - 24) / 3;
      for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(4,19,31,${0.25 + i * 0.12})`; ctx.beginPath(); ctx.roundRect(x + 6 + i * (pw + 6), y + 8, pw, hh - 16, 4); ctx.fill(); }
      const k = (t * 0.6) % 3;
      ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.beginPath(); ctx.arc(x + ww / 2 - 8 + Math.floor(k) * 8, y + hh - 5, 1.6, 0, TAU); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(x + ww / 2, y + hh / 2, Math.min(ww, hh) * 0.16, 0, TAU); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      const s = Math.min(ww, hh) * 0.07, px = x + ww / 2 + s * 0.2, py = y + hh / 2;
      ctx.beginPath(); ctx.moveTo(px - s, py - s * 1.1); ctx.lineTo(px + s * 1.1, py); ctx.lineTo(px - s, py + s * 1.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(x + 8, y + hh - 8, ww - 16, 2);
      ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillRect(x + 8, y + hh - 8, (ww - 16) * ((t * 0.15) % 1), 2);
    }
  };

  return (ctx, t, ptr) => {
    const dt = clamp(t - lastT, 0, 0.05); lastT = t;
    ctx.clearRect(0, 0, w, h);
    const yaw = t * 0.35 + ptr.x * 1.2, tilt = 0.35 + ptr.y * 0.5;
    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    const proj = (p: number[]): [number, number, number] => { const x = p[0] * cyaw - p[2] * syaw, z = p[0] * syaw + p[2] * cyaw, y = p[1] * ct - z * st, zz = p[1] * st + z * ct; return [cx + x * R, cy + y * R, zz]; };

    // inputs: product data cards along three lanes, absorbed into the core as sparks
    ctx.setLineDash([2, 6]); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(92,227,223,0.2)";
    for (let l = 0; l < 3; l++) { ctx.beginPath(); for (let k = 0; k <= 24; k++) { const [x, y] = inPath(l, k / 24); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.setLineDash([]);
    const first = Math.floor((t - TRAVEL) / SPAWN), lastI = Math.floor(t / SPAWN);
    let pulse = 0;
    for (let i = first; i <= lastI; i++) {
      const p = (t - i * SPAWN) / TRAVEL;
      if (p < 0 || p > 1) continue;
      const lane = ((i * 7) % 3 + 3) % 3;
      const [x, y] = inPath(lane, inOut(p));
      const a = clamp(p * 5) * clamp((1 - p) * 8), sc = 1 - clamp((p - 0.8) * 4) * 0.6;
      ctx.globalAlpha = a;
      ctx.fillStyle = "#0d2233"; ctx.strokeStyle = "rgba(156,220,226,0.6)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(x - 16 * sc, y - 11 * sc, 32 * sc, 22 * sc, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(156,220,226,0.7)";
      ctx.fillRect(x - 11 * sc, y - 5 * sc, 8 * sc, 8 * sc); ctx.fillRect(x - 0 * sc, y - 5 * sc, 11 * sc, 1.6); ctx.fillRect(x, y - 1 * sc, 9 * sc, 1.4); ctx.fillRect(x, y + 3 * sc, 6 * sc, 1.4);
      ctx.globalAlpha = 1;
      if (p > 0.92) pulse = Math.max(pulse, (p - 0.92) * 12);
    }
    if (lastI !== lastSpawn) { lastSpawn = lastI; for (let s = 0; s < 14; s++) sparks.push({ a: Math.PI + (Math.random() - 0.5) * 1.2, r: 1.15 + Math.random() * 0.3, v: 0.5 + Math.random() * 0.6, life: 1 }); }
    for (let s = sparks.length - 1; s >= 0; s--) {
      const sp = sparks[s]; sp.r -= sp.v * dt; sp.a += dt * 2.2; sp.life -= dt * 0.9;
      if (sp.r < 0.12 || sp.life <= 0) { sparks.splice(s, 1); continue; }
      ctx.fillStyle = `rgba(200,255,252,${sp.life})`;
      ctx.beginPath(); ctx.arc(cx + Math.cos(sp.a) * sp.r * R, cy + Math.sin(sp.a) * sp.r * R * 0.8, 1.4, 0, TAU); ctx.fill();
    }

    // core: a turning network sphere inside two tilted orbit rings
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2.3);
    halo.addColorStop(0, `rgba(25,195,204,${0.3 + pulse * 0.15})`); halo.addColorStop(1, "rgba(25,195,204,0)");
    ctx.fillStyle = halo; ctx.fillRect(cx - R * 2.3, cy - R * 2.3, R * 4.6, R * 4.6);
    const P2 = pts.map(proj);
    edges.forEach(([a, b]) => {
      const d = (P2[a][2] + P2[b][2]) / 2;
      ctx.strokeStyle = `rgba(92,227,223,${0.08 + (d + 1) * 0.22})`; ctx.lineWidth = d > 0 ? 1 : 0.6;
      ctx.beginPath(); ctx.moveTo(P2[a][0], P2[a][1]); ctx.lineTo(P2[b][0], P2[b][1]); ctx.stroke();
    });
    P2.forEach(([x, y, z], i) => {
      const fl = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
      ctx.fillStyle = `rgba(200,255,252,${0.2 + (z + 1) * 0.35 * fl})`;
      ctx.beginPath(); ctx.arc(x, y, z > 0 ? 1.7 : 1, 0, TAU); ctx.fill();
    });
    [[1.45, 0.9, 0.5], [1.7, -0.6, -0.4]].forEach(([rr, sp, tl]) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(tl);
      ctx.strokeStyle = "rgba(92,227,223,0.22)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(0, 0, R * rr, R * rr * 0.32, 0, 0, TAU); ctx.stroke();
      for (let k = 0; k < 3; k++) {
        const a = t * sp + (k * TAU) / 3;
        ctx.fillStyle = Math.sin(a) > 0 ? "#c8fffc" : "rgba(92,227,223,0.45)";
        ctx.beginPath(); ctx.arc(Math.cos(a) * R * rr, Math.sin(a) * R * rr * 0.32, Math.sin(a) > 0 ? 2.6 : 1.6, 0, TAU); ctx.fill();
      }
      ctx.restore();
    });
    if (pulse > 0) { ctx.beginPath(); ctx.arc(cx, cy, R * (1.05 + pulse * 0.6), 0, TAU); ctx.strokeStyle = `rgba(200,255,252,${(1 - pulse) * 0.5})`; ctx.lineWidth = 1.2; ctx.stroke(); }
    label(ctx, f, "Wispa engine", cx, cy + R * 1.95, "#5ce3df", "center");
    label(ctx, f, "Product data", x0, inY[0] - R * 0.5, "rgba(156,220,226,0.75)");

    // outputs: each frame is generated, reviewed, then delivered, one after another
    frames.forEach((fr, i) => {
      const local = ((t - i * STEP) % CYCLE + CYCLE) % CYCLE;
      const gen = clamp((local - 0.3) / 1.4), rev = clamp((local - 1.9) / 1), done = local > 3, out = clamp((local - 5.7) / 0.6);
      // frame shell
      ctx.strokeStyle = "rgba(156,220,226,0.22)"; ctx.lineWidth = 1;
      ctx.fillStyle = "rgba(8,22,34,0.8)";
      ctx.beginPath(); ctx.roundRect(fr.x, fr.y, fw, fh, 10); ctx.fill(); ctx.stroke();
      // beam from the core while generating
      if (gen > 0 && gen < 1) {
        const tx = fr.x + fw / 2, ty = fr.y + fh * gen;
        const g = ctx.createLinearGradient(cx, cy, tx, ty);
        g.addColorStop(0, "rgba(92,227,223,0)"); g.addColorStop(1, "rgba(92,227,223,0.55)");
        ctx.strokeStyle = g; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx + R * 1.05, cy); ctx.quadraticCurveTo((cx + tx) / 2, cy, tx - fw / 2, ty); ctx.stroke();
      }
      // the image develops top to bottom, then holds and fades for the next run
      if (gen > 0) {
        ctx.save();
        ctx.beginPath(); ctx.roundRect(fr.x + 5, fr.y + 5, fw - 10, (fh - 10) * inOut(gen), 7); ctx.clip();
        ctx.globalAlpha = 1 - out;
        art(ctx, i, fr.x + 5, fr.y + 5, fw - 10, fh - 10, t);
        ctx.restore();
        if (gen < 1) { ctx.fillStyle = "rgba(200,255,252,0.9)"; ctx.fillRect(fr.x + 5, fr.y + 5 + (fh - 10) * inOut(gen) - 1, fw - 10, 1.5); }
      }
      // review: a scan box checks it against the brand rules
      if (rev > 0 && rev < 1) {
        const sy = fr.y + 5 + (fh - 10) * rev;
        ctx.strokeStyle = "rgba(98,228,196,0.8)"; ctx.lineWidth = 1;
        ctx.strokeRect(fr.x + 9, Math.max(fr.y + 9, sy - 16), fw - 18, 16);
      }
      if (done) {
        const b = outBack(clamp((local - 3) / 0.5)) * (1 - out);
        if (b > 0) {
          const bx = fr.x + fw - 16, by = fr.y + 16;
          ctx.fillStyle = `rgba(98,228,196,${clamp(b)})`; ctx.beginPath(); ctx.arc(bx, by, 8 * b, 0, TAU); ctx.fill();
          ctx.strokeStyle = "#04131f"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(bx - 3.2 * b, by); ctx.lineTo(bx - 0.8 * b, by + 2.6 * b); ctx.lineTo(bx + 3.6 * b, by - 2.6 * b); ctx.stroke();
        }
      }
      label(ctx, f, fr.name, fr.x + 2, fr.y + fh + 16, done && out < 1 ? "rgba(237,244,246,0.85)" : "rgba(237,244,246,0.4)", "left", 9.5);
    });

    // the workflow, step by step
    const steps = ["Data", "Generate", "Review", "Deliver"], si = Math.floor((t % CYCLE) / STEP);
    const sx0 = 28, sx1 = w - 28, sy = h - 58, span = (sx1 - sx0) / (steps.length - 1);
    ctx.strokeStyle = "rgba(237,244,246,0.12)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx0, sy); ctx.lineTo(sx1, sy); ctx.stroke();
    ctx.strokeStyle = "#5ce3df"; ctx.beginPath(); ctx.moveTo(sx0, sy); ctx.lineTo(sx0 + span * ((t % CYCLE) / STEP), sy); ctx.stroke();
    steps.forEach((s, i) => {
      const x = sx0 + span * i, on = i <= si;
      ctx.fillStyle = on ? "#5ce3df" : "#0b1a28"; ctx.strokeStyle = on ? "#5ce3df" : "rgba(237,244,246,0.25)";
      ctx.beginPath(); ctx.arc(x, sy, i === si ? 5 : 3.5, 0, TAU); ctx.fill(); ctx.stroke();
      label(ctx, f, s, x, sy + 22, i === si ? "#c8fffc" : "rgba(237,244,246,0.45)", i === 0 ? "left" : i === steps.length - 1 ? "right" : "center", 9.5);
    });
  };
}

const FACTORY: Record<CaseKind, (w: number, h: number, f: Fonts) => Draw> = { fis: catalogue, sd: modular, engine: pipeline };

const BACKDROP: Record<CaseKind, string> = {
  fis: "bg-[radial-gradient(110%_80%_at_85%_0%,rgb(47_201_207/0.32),transparent_60%),linear-gradient(160deg,#0b3540,#04121b_78%)]",
  sd: "bg-[radial-gradient(90%_75%_at_50%_42%,#2c3632,#111816_78%)]",
  engine:
    "bg-[#06101d] bg-[radial-gradient(70%_60%_at_50%_46%,rgb(25_195_204/0.12),transparent_70%),linear-gradient(rgb(92_227_223/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(92_227_223/0.06)_1px,transparent_1px)] [background-size:auto,40px_40px,40px_40px]",
};

export default function CaseArt({ kind, active }: { kind: CaseKind; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
    window.dispatchEvent(new Event("wispa:case"));
  }, [active]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = reducedMotion();
    const root = getComputedStyle(document.documentElement);
    const fonts: Fonts = { display: root.getPropertyValue("--font-site-display").trim() || "Manrope, sans-serif", body: root.getPropertyValue("--font-site-body").trim() || "DM Sans, sans-serif" };
    const ptr: Ptr = { x: 0, y: 0 }, target: Ptr = { x: 0, y: 0 };
    let draw: Draw = () => {};
    let raf = 0, running = false, visible = false, t = 1.2, last = 0;
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw = FACTORY[kind](w, h, fonts);
      draw(ctx, reduce ? 6 : t, ptr);
    };
    const loop = (now: number) => {
      t += clamp((now - last) / 1000, 0, 0.05); last = now;
      ptr.x += (target.x - ptr.x) * 0.05; ptr.y += (target.y - ptr.y) * 0.05;
      draw(ctx, t, ptr);
      if (running) raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      const on = visible && activeRef.current && !reduce && !document.hidden;
      if (on === running) return;
      running = on;
      if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf);
    };
    const host = canvas.parentElement ?? canvas;
    const move = (e: PointerEvent) => { const r = host.getBoundingClientRect(); target.x = (e.clientX - r.left) / r.width - 0.5; target.y = (e.clientY - r.top) / r.height - 0.5; };
    const leave = () => { target.x = 0; target.y = 0; };
    host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave);
    size();
    document.fonts?.ready.then(size);
    const ro = new ResizeObserver(size); ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
    io.observe(canvas);
    window.addEventListener("wispa:case", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave);
      window.removeEventListener("wispa:case", sync); document.removeEventListener("visibilitychange", sync);
    };
  }, [kind]);

  return (
    <div data-art className={cn("absolute inset-0 overflow-hidden", BACKDROP[kind])}>
      <canvas ref={ref} className="absolute inset-0 size-full" aria-hidden="true" />
    </div>
  );
}
