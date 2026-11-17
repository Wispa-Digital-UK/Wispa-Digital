'use client';

import { useEffect, useRef } from 'react';
import { reducedMotion } from '@/lib/gsap';

/* Generative pieces for the case studies. Each one shows what the work does,
   rather than imitating a screenshot: a catalogue organising itself, modular
   sofas reconfiguring, product data turning into on-brand assets. */

export type CaseKind = 'fis' | 'sd' | 'engine';
type Draw = (ctx: CanvasRenderingContext2D, t: number) => void;
type Fonts = { display: string; body: string };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const hex = (h: string) => { const m = h.replace('#', '').match(/.{2}/g)!; return m.map((x) => parseInt(x, 16)); };
const mixHex = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`; };

function label(ctx: CanvasRenderingContext2D, f: Fonts, text: string, x: number, y: number, colour: string, align: CanvasTextAlign = 'left', size = 10.5) {
  ctx.font = `600 ${size}px ${f.body}`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  // letter-spaced uppercase
  const s = text.toUpperCase().split('').join('  ');
  ctx.fillText(s, x, y);
}

/* ───────── Furniture Instore: a catalogue that organises itself ───────── */
function catalogue(w: number, h: number, f: Fonts): Draw {
  const wide = w > 560;
  const cols = wide ? 9 : 7, rows = wide ? 6 : 5, n = cols * rows;
  const gap = Math.max(6, w * 0.011);
  const size = Math.min((w * 0.8 - gap * (cols - 1)) / cols, (h * 0.66 - gap * (rows - 1)) / rows);
  const gw = cols * size + (cols - 1) * gap, gh = rows * size + (rows - 1) * gap;
  const ox = (w - gw) / 2, oy = (h - gh) / 2 - h * 0.03;
  const TONES = ['#eaf6f5', '#8cefeb', '#2fc9cf', '#0f8f9a', '#21515b'];
  const tiles = Array.from({ length: n }, (_, i) => ({
    tone: [0, 0, 1, 1, 2, 2, 2, 3, 3, 4][Math.floor(Math.random() * 10)],
    prod: Math.random() < 0.5,
    col: i % cols, row: Math.floor(i / cols),
    cx: ox * 0.4 + Math.random() * (w - ox * 0.8 - size), cy: h * 0.06 + Math.random() * (h * 0.78 - size), cr: (Math.random() - 0.5) * 1.3,
  }));
  const rank = tiles.map((_, i) => i).sort((a, b) => tiles[a].tone - tiles[b].tone || a - b);
  const sortedAt = new Array(n); rank.forEach((ti, r) => { sortedAt[ti] = r; });
  const at = (k: number) => [ox + (k % cols) * (size + gap), oy + Math.floor(k / cols) * (size + gap)];
  type S = { x: number; y: number; r: number; s: number; a: number };
  const chaos = (i: number): S => ({ x: tiles[i].cx, y: tiles[i].cy, r: tiles[i].cr, s: 0.72, a: 0.5 });
  const grid = (i: number): S => { const [x, y] = at(i); return { x, y, r: 0, s: 1, a: 1 }; };
  const sorted = (i: number): S => { const [x, y] = at(sortedAt[i]); return { x, y, r: 0, s: 1, a: 1 }; };
  const feature = (i: number): S => { const b = sorted(i); const on = tiles[i].tone <= 1; return { ...b, s: on ? 1.05 : 0.9, a: on ? 1 : 0.18 }; };
  const mix = (A: S, B: S, k: number): S => ({ x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), r: lerp(A.r, B.r, k), s: lerp(A.s, B.s, k), a: lerp(A.a, B.a, k) });
  const P = 10.4;

  return (ctx, t) => {
    const T = t % P;
    ctx.clearRect(0, 0, w, h);
    let phase = 'Catalogue';
    const sweep = T > 2.1 && T < 3.9 ? (T - 2.1) / 1.8 : -1;
    const barY = oy - size + (gh + size * 2) * sweep;
    for (let i = 0; i < n; i++) {
      const tl = tiles[i];
      const dGrid = ((tl.col + tl.row) / (cols + rows)) * 0.7, dOther = (i / n) * 0.45;
      let s: S;
      if (T < 2.1) s = mix(chaos(i), grid(i), outExpo(clamp((T - dGrid) / 1.3)));
      else if (T < 4) { s = grid(i); phase = 'Optimise'; }
      else if (T < 5.7) { s = mix(grid(i), sorted(i), inOut(clamp((T - 4 - dOther) / 1.1))); phase = 'Collections'; }
      else if (T < 8.6) { s = mix(sorted(i), feature(i), outExpo(clamp((T - 5.9 - dOther) / 1))); phase = 'Campaigns'; }
      else s = mix(feature(i), chaos(i), inOut(clamp((T - 8.6 - dOther) / 1.3)));
      const cx = s.x + size / 2, cy = s.y + size / 2;
      const lift = sweep >= 0 ? clamp(1 - Math.abs(cy - barY) / (size * 1.3)) : 0;
      ctx.save();
      ctx.translate(cx, cy - lift * 4);
      ctx.rotate(s.r);
      const sc = s.s * (1 + lift * 0.07);
      ctx.scale(sc, sc);
      ctx.globalAlpha = clamp(s.a + lift * 0.3);
      ctx.shadowColor = 'rgba(0,10,14,0.45)'; ctx.shadowBlur = 14 + lift * 10; ctx.shadowOffsetY = 6;
      ctx.fillStyle = TONES[tl.tone];
      ctx.beginPath(); ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.16); ctx.fill();
      ctx.shadowColor = 'transparent';
      if (lift > 0.05) { ctx.strokeStyle = `rgba(200,255,252,${lift})`; ctx.lineWidth = 1.5; ctx.stroke(); }
      if (tl.prod) {
        // a small sofa in silhouette
        const u = size / 100;
        ctx.fillStyle = tl.tone <= 2 ? 'rgba(6,30,38,0.55)' : 'rgba(234,246,245,0.7)';
        ctx.beginPath(); ctx.roundRect(-30 * u, -14 * u, 60 * u, 18 * u, 6 * u); ctx.fill();
        ctx.beginPath(); ctx.roundRect(-36 * u, -4 * u, 12 * u, 22 * u, 4 * u); ctx.roundRect(24 * u, -4 * u, 12 * u, 22 * u, 4 * u); ctx.fill();
        ctx.beginPath(); ctx.roundRect(-24 * u, 4 * u, 48 * u, 12 * u, 3 * u); ctx.fill();
      }
      ctx.restore();
    }
    if (sweep >= 0) {
      const g = ctx.createLinearGradient(ox - 30, 0, ox + gw + 30, 0);
      g.addColorStop(0, 'rgba(200,255,252,0)'); g.addColorStop(0.5, 'rgba(200,255,252,0.85)'); g.addColorStop(1, 'rgba(200,255,252,0)');
      ctx.fillStyle = g; ctx.fillRect(ox - 30, barY - 0.75, gw + 60, 1.5);
    }
    // caption
    label(ctx, f, 'Furniture Instore', 28, h - 30, 'rgba(237,244,246,0.6)');
    label(ctx, f, phase, w - 28, h - 30, '#8cefeb', 'right');
    ctx.fillStyle = 'rgba(237,244,246,0.14)'; ctx.fillRect(28, h - 20, w - 56, 1);
    ctx.fillStyle = '#5ce3df'; ctx.fillRect(28, h - 20, (w - 56) * (T / P), 1);
  };
}

/* ───────── Sofa Direct: modular sofas reconfiguring ───────── */
type M = { x: number; y: number; w: number; h: number; b: [number, number, number, number]; a: number };
const mod = (x: number, y: number, w = 1, h = 1, b: [number, number, number, number] = [1, 0, 0, 0]): M => ({ x, y, w, h, b, a: 1 });
const arm = (x: number, y: number, w = 0.32, h = 1): M => ({ x, y, w, h, b: [0, 0, 0, 0], a: 1 });
const CONFIGS: Array<{ name: string; code: string; m: Array<M | null> }> = [
  { name: 'Three seater', code: '3S', m: [arm(0, 0), mod(0.32, 0), mod(1.32, 0), mod(2.32, 0), arm(3.32, 0), null, null, null] },
  { name: 'Corner group', code: '2C2', m: [arm(0, 0), mod(0.32, 0), mod(1.32, 0), mod(2.32, 0, 1, 1, [1, 1, 0, 0]), mod(2.32, 1, 1, 1, [0, 1, 0, 0]), mod(2.32, 2, 1, 1, [0, 1, 0, 0]), arm(2.32, 3, 1, 0.32), null] },
  { name: 'Chaise', code: '3C1', m: [arm(0, 0), mod(0.32, 0), mod(1.32, 0), mod(2.32, 0, 1.08, 1.95), null, null, null, null] },
  { name: 'U-shape', code: 'U4', m: [mod(0, 0, 1, 1, [1, 0, 0, 1]), mod(1, 0), mod(2, 0), mod(3, 0, 1, 1, [1, 1, 0, 0]), mod(0, 1, 1, 1, [0, 0, 0, 1]), mod(3, 1, 1, 1, [0, 1, 0, 0]), arm(0, 2, 1, 0.32), arm(3, 2, 1, 0.32)] },
];
const FABRICS = [['#d3c8ba', '#ad9f8f'], ['#a3aa93', '#7f8770'], ['#c19883', '#9a735f'], ['#96a1aa', '#717c86']];

function modular(w: number, h: number, f: Fonts): Draw {
  const U = Math.min(w * 0.16, h * 0.19);
  // centre each configuration on the stage
  const layouts = CONFIGS.map((c) => {
    const real = c.m.filter(Boolean) as M[];
    const minX = Math.min(...real.map((m) => m.x)), maxX = Math.max(...real.map((m) => m.x + m.w));
    const minY = Math.min(...real.map((m) => m.y)), maxY = Math.max(...real.map((m) => m.y + m.h));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    return c.m.map((m) => (m ? { ...m, x: m.x - cx, y: m.y - cy } : { x: -0.1, y: -0.1, w: 0.2, h: 0.2, b: [0, 0, 0, 0] as [number, number, number, number], a: 0 }));
  });
  const HOLD = 3.4, MOVE = 1.25, P = CONFIGS.length * HOLD;
  const sx = w / 2, sy = h * 0.47;

  return (ctx, t) => {
    const T = t % P, ci = Math.floor(T / HOLD), local = T - ci * HOLD, prev = (ci + CONFIGS.length - 1) % CONFIGS.length;
    ctx.clearRect(0, 0, w, h);
    // floor light
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, U * 3.2);
    g.addColorStop(0, 'rgba(255,240,225,0.10)'); g.addColorStop(1, 'rgba(255,240,225,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const fk = outExpo(clamp(local / MOVE));
    const body = mixHex(FABRICS[prev][0], FABRICS[ci][0], fk), back = mixHex(FABRICS[prev][1], FABRICS[ci][1], fk);
    for (let i = 0; i < 8; i++) {
      const A = layouts[prev][i], B = layouts[ci][i];
      const k = outExpo(clamp((local - i * 0.06) / MOVE));
      const m = { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), w: lerp(A.w, B.w, k), h: lerp(A.h, B.h, k), a: lerp(A.a, B.a, k), b: A.b.map((v, j) => lerp(v, B.b[j], k)) };
      if (m.a < 0.02) continue;
      const x = sx + m.x * U + 2, y = sy + m.y * U + 2, mw = m.w * U - 4, mh = m.h * U - 4, r = U * 0.1;
      ctx.globalAlpha = m.a;
      ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
      ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(x, y, mw, mh, r); ctx.fill();
      ctx.shadowColor = 'transparent';
      // backs
      const bt = U * 0.24;
      ctx.fillStyle = back;
      if (m.b[0] > 0.01) { ctx.globalAlpha = m.a * m.b[0]; ctx.beginPath(); ctx.roundRect(x, y, mw, bt, [r, r, 4, 4]); ctx.fill(); }
      if (m.b[1] > 0.01) { ctx.globalAlpha = m.a * m.b[1]; ctx.beginPath(); ctx.roundRect(x + mw - bt, y, bt, mh, [4, r, r, 4]); ctx.fill(); }
      if (m.b[3] > 0.01) { ctx.globalAlpha = m.a * m.b[3]; ctx.beginPath(); ctx.roundRect(x, y, bt, mh, [r, 4, 4, r]); ctx.fill(); }
      ctx.globalAlpha = m.a;
      // cushion seam and highlight
      if (m.w > 0.6 && m.h > 0.6) {
        ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(x + U * 0.1 + (m.b[3] > 0.5 ? bt : 0), y + U * 0.1 + (m.b[0] > 0.5 ? bt : 0), mw - U * 0.2 - (m.b[1] > 0.5 ? bt : 0) - (m.b[3] > 0.5 ? bt : 0), mh - U * 0.2 - (m.b[0] > 0.5 ? bt : 0), r * 0.7); ctx.stroke();
      }
      const hl = ctx.createLinearGradient(x, y, x + mw, y + mh);
      hl.addColorStop(0, 'rgba(255,255,255,0.14)'); hl.addColorStop(0.6, 'rgba(255,255,255,0)');
      ctx.fillStyle = hl; ctx.beginPath(); ctx.roundRect(x, y, mw, mh, r); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // caption + swatches
    const c = CONFIGS[ci];
    label(ctx, f, 'Build your set', 28, 40, 'rgba(237,244,246,0.55)');
    ctx.font = `700 ${Math.round(Math.min(30, w * 0.045))}px ${f.display}`;
    ctx.textAlign = 'left'; ctx.fillStyle = `rgba(237,244,246,${clamp(local / 0.5)})`;
    ctx.fillText(c.name, 28, h - 34);
    label(ctx, f, `Sofa Direct · ${c.code}`, 28, h - 62, 'rgba(206,214,200,0.75)');
    FABRICS.forEach((fab, i) => {
      const x = w - 28 - (FABRICS.length - 1 - i) * 30, y = h - 42;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = fab[0]; ctx.fill();
      if (i === ci) { ctx.beginPath(); ctx.arc(x, y, 13.5, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(237,244,246,0.85)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    });
  };
}

/* ───────── Wispa AI Production Studio: data in, assets out ───────── */
function pipeline(w: number, h: number, f: Fonts): Draw {
  const cx = w * 0.5, cy = h * 0.46, R = Math.min(w, h) * 0.13;
  const inY = [-1, 0, 1].map((k) => cy + k * R * 0.95);
  const OUT = ['Static', 'Carousel', 'Video', 'Ads'];
  const outY = [-1.5, -0.5, 0.5, 1.5].map((k) => cy + k * R * 0.92);
  const x0 = w * 0.08, x1 = w * 0.86;
  const inPath = (lane: number, p: number) => { const q = 1 - p, ax = x0, ay = inY[lane], bx = cx - R * 1.9, by = inY[lane], ex = cx - R * 0.95, ey = cy; return [q * q * ax + 2 * q * p * bx + p * p * ex, q * q * ay + 2 * q * p * by + p * p * ey]; };
  const outPath = (lane: number, p: number) => { const q = 1 - p, ax = cx + R * 0.95, ay = cy, bx = cx + R * 2, by = outY[lane], ex = x1, ey = outY[lane]; return [q * q * ax + 2 * q * p * bx + p * p * ex, q * q * ay + 2 * q * p * by + p * p * ey]; };
  const SPAWN = 0.55, TRAVEL = 1.9;

  const shape = (ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, a: number) => {
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(92,227,223,0.16)'; ctx.strokeStyle = '#5ce3df'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (kind === 0) ctx.roundRect(x - 10, y - 10, 20, 20, 3);
    if (kind === 1) { ctx.roundRect(x - 16, y - 7, 9, 14, 2); ctx.roundRect(x - 4.5, y - 7, 9, 14, 2); ctx.roundRect(x + 7, y - 7, 9, 14, 2); }
    if (kind === 2) ctx.roundRect(x - 15, y - 9, 30, 18, 3);
    if (kind === 3) ctx.roundRect(x - 7, y - 12, 14, 24, 3);
    ctx.fill(); ctx.stroke();
    if (kind === 2) { ctx.beginPath(); ctx.moveTo(x - 3, y - 4.5); ctx.lineTo(x + 5, y); ctx.lineTo(x - 3, y + 4.5); ctx.closePath(); ctx.fillStyle = '#5ce3df'; ctx.fill(); }
    ctx.globalAlpha = 1;
  };

  return (ctx, t) => {
    ctx.clearRect(0, 0, w, h);
    // lanes
    ctx.setLineDash([2, 6]); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(92,227,223,0.22)';
    for (let l = 0; l < 3; l++) { ctx.beginPath(); for (let k = 0; k <= 30; k++) { const [x, y] = inPath(l, k / 30); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
    for (let l = 0; l < 4; l++) { ctx.beginPath(); for (let k = 0; k <= 30; k++) { const [x, y] = outPath(l, k / 30); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.setLineDash([]);

    // inputs: product data cards
    const first = Math.floor((t - TRAVEL) / SPAWN);
    let pulse = 0;
    for (let i = first; i <= Math.floor(t / SPAWN); i++) {
      const born = i * SPAWN, p = (t - born) / TRAVEL;
      if (p < 0 || p > 1) continue;
      const lane = ((i * 7) % 3 + 3) % 3;
      const [x, y] = inPath(lane, inOut(p));
      const a = clamp(p * 5) * clamp((1 - p) * 6);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#0d2233'; ctx.strokeStyle = 'rgba(156,220,226,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(x - 15, y - 10, 30, 20, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(156,220,226,0.65)';
      ctx.fillRect(x - 10, y - 5, 12, 2); ctx.fillRect(x - 10, y - 1, 20, 1.5); ctx.fillRect(x - 10, y + 3, 16, 1.5);
      ctx.globalAlpha = 1;
      if (p > 0.9) pulse = Math.max(pulse, (p - 0.9) * 10);
    }
    // outputs: each input becomes an asset in one of four formats
    for (let i = first - 4; i <= Math.floor((t - TRAVEL) / SPAWN); i++) {
      const born = i * SPAWN + TRAVEL, p = (t - born) / TRAVEL;
      if (p < 0 || p > 1) continue;
      const lane = ((i * 5) % 4 + 4) % 4;
      const [x, y] = outPath(lane, outExpo(p));
      shape(ctx, lane, x, y, clamp(p * 6) * clamp((1 - p) * 5));
    }
    // engine
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2.4);
    g.addColorStop(0, `rgba(25,195,204,${0.28 + pulse * 0.2})`); g.addColorStop(1, 'rgba(25,195,204,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - R * 2.4, cy - R * 2.4, R * 4.8, R * 4.8);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.78, 0, Math.PI * 2);
    const core = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, 0, cx, cy, R * 0.8);
    core.addColorStop(0, '#0d4c5e'); core.addColorStop(1, '#04131f');
    ctx.fillStyle = core; ctx.fill();
    ctx.strokeStyle = `rgba(92,227,223,${0.7 + pulse * 0.3})`; ctx.lineWidth = 1.2; ctx.stroke();
    [[1.0, 0.7, 1.3], [1.18, -0.45, 0.9], [1.36, 0.28, 0.6]].forEach(([rr, sp, len], j) => {
      for (let s = 0; s < 3; s++) {
        const a0 = t * sp + s * ((Math.PI * 2) / 3) + j;
        ctx.beginPath(); ctx.arc(cx, cy, R * rr, a0, a0 + len);
        ctx.strokeStyle = `rgba(92,227,223,${0.55 - j * 0.14})`; ctx.lineWidth = j === 0 ? 2 : 1; ctx.stroke();
      }
    });
    // signal mark in the core
    ctx.lineCap = 'round'; ctx.strokeStyle = '#5ce3df';
    [0.42, 0.28, 0.14].forEach((rr, j) => {
      ctx.globalAlpha = 0.35 + 0.65 * clamp(Math.sin(t * 3 - j * 0.6) * 0.5 + 0.5);
      ctx.beginPath(); ctx.arc(cx, cy + R * 0.22, R * rr, Math.PI * 1.22, Math.PI * 1.78); ctx.lineWidth = 3; ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(cx, cy + R * 0.22, 2.6, 0, Math.PI * 2); ctx.fillStyle = '#5ce3df'; ctx.fill();
    ctx.lineCap = 'butt';
    if (pulse > 0) { ctx.beginPath(); ctx.arc(cx, cy, R * (1 + pulse * 0.7), 0, Math.PI * 2); ctx.strokeStyle = `rgba(200,255,252,${(1 - pulse) * 0.5})`; ctx.stroke(); }

    // labels
    label(ctx, f, 'Product data', x0, inY[0] - 22, 'rgba(156,220,226,0.75)');
    OUT.forEach((o, i) => label(ctx, f, o, x1 + 16, outY[i] + 4, 'rgba(237,244,246,0.8)', 'left', 10));
    label(ctx, f, 'Wispa engine', cx, cy + R * 1.36 + 26, '#5ce3df', 'center');
    label(ctx, f, 'Brand rules · review · delivery', 28, h - 30, 'rgba(237,244,246,0.55)');
    const blink = Math.sin(t * 2.4) > -0.3;
    ctx.beginPath(); ctx.arc(w - 140, h - 34, 4, 0, Math.PI * 2); ctx.fillStyle = blink ? '#62e4c4' : 'rgba(98,228,196,0.3)'; ctx.fill();
    label(ctx, f, 'Fidelity check', w - 28, h - 30, 'rgba(143,193,204,0.9)', 'right');
  };
}

const FACTORY: Record<CaseKind, (w: number, h: number, f: Fonts) => Draw> = { fis: catalogue, sd: modular, engine: pipeline };

export default function CaseArt({ kind, active }: { kind: CaseKind; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
    window.dispatchEvent(new Event('wispa:case'));
  }, [active]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const reduce = reducedMotion();
    const css = getComputedStyle(document.documentElement);
    const fonts: Fonts = { display: css.getPropertyValue('--font-display').trim() || 'Manrope, sans-serif', body: css.getPropertyValue('--font-body').trim() || 'DM Sans, sans-serif' };
    let draw: Draw = () => {};
    let raf = 0, running = false, visible = false, t = 1.2, last = performance.now();
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw = FACTORY[kind](w, h, fonts);
      draw(ctx, reduce ? 3 : t);
    };
    const loop = (now: number) => {
      t += Math.min((now - last) / 1000, 0.05); last = now;
      draw(ctx, t);
      if (running) raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      const on = visible && activeRef.current && !reduce && !document.hidden;
      if (on === running) return;
      running = on;
      if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf);
    };
    size();
    document.fonts?.ready.then(size);
    const ro = new ResizeObserver(size); ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
    io.observe(canvas);
    window.addEventListener('wispa:case', sync);
    document.addEventListener('visibilitychange', sync);
    return () => { running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener('wispa:case', sync); document.removeEventListener('visibilitychange', sync); };
  }, [kind]);

  return <canvas ref={ref} className="case-canvas" aria-hidden="true" />;
}
