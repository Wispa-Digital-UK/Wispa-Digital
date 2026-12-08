/* Isometric drawing for the Shopify section: a storefront layer (the theme) floating above an
   engine layer (the app), joined by beams of data. Focus moves between the two layers. */

type Rect = [number, number, number, number]; // u, v, width, depth on a 10 × 10 plane
type Params = { theme: number; app: number; link: number; lift: number };

const C30 = Math.cos(Math.PI / 6), S30 = 0.5;

/* Theme blocks: header, hero, four product cards, banner, two footer bands. Three layouts it reflows between. */
const KIND = ['header', 'hero', 'card', 'card', 'card', 'card', 'banner', 'foot', 'foot'] as const;
const HEIGHT: Record<(typeof KIND)[number], number> = { header: 0.22, hero: 0.6, card: 0.42, banner: 0.3, foot: 0.16 };
const LAYOUTS: Rect[][] = [
  [[0.4, 0.4, 9.2, 0.9], [0.4, 1.7, 9.2, 2.9], [0.4, 5.0, 2.0, 2.0], [2.75, 5.0, 2.0, 2.0], [5.1, 5.0, 2.0, 2.0], [7.45, 5.0, 2.15, 2.0], [0.4, 7.4, 5.8, 1.1], [6.6, 7.4, 3.0, 1.1], [0.4, 8.9, 9.2, 0.7]],
  [[0.4, 0.4, 9.2, 0.9], [0.4, 1.7, 5.3, 4.3], [6.1, 1.7, 1.6, 2.0], [8.0, 1.7, 1.6, 2.0], [6.1, 4.0, 1.6, 2.0], [8.0, 4.0, 1.6, 2.0], [0.4, 6.4, 9.2, 1.5], [0.4, 8.3, 4.4, 1.3], [5.2, 8.3, 4.4, 1.3]],
  [[0.4, 0.4, 9.2, 0.9], [0.4, 1.7, 9.2, 1.6], [0.4, 3.7, 4.4, 1.9], [5.2, 3.7, 4.4, 1.9], [0.4, 6.0, 4.4, 1.9], [5.2, 6.0, 4.4, 1.9], [0.4, 8.3, 5.8, 1.3], [6.6, 8.3, 3.0, 0.55], [6.6, 9.05, 3.0, 0.55]],
];
/* Engine nodes: a core and the services around it. */
const NODES: Array<{ u: number; v: number; s: number; label: string }> = [
  { u: 5, v: 5, s: 1.5, label: 'App core' },
  { u: 1.6, v: 1.6, s: 0.8, label: 'Admin API' },
  { u: 8.4, v: 1.6, s: 0.8, label: 'Webhooks' },
  { u: 1.6, v: 8.4, s: 0.8, label: 'Functions' },
  { u: 8.4, v: 8.4, s: 0.8, label: 'ERP / PIM' },
  { u: 5, v: 1.2, s: 0.6, label: '' },
  { u: 1.2, v: 5, s: 0.6, label: '' },
  { u: 8.8, v: 5, s: 0.6, label: 'Metafields' },
  { u: 5, v: 8.8, s: 0.6, label: '' },
];
/* Beams: engine node → theme block it powers (app blocks inside the theme). */
const BEAMS: Array<[number, number]> = [[0, 1], [2, 4], [4, 6], [7, 5]];

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function createShopArt(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const p: Params = { theme: 1, app: 0.35, link: 0.25, lift: 0 };
  let w = 0, h = 0, S = 20, ox = 0, oy = 0, dpr = 1, raf = 0, running = false, t = 0, last = 0;
  let px = 0, py = 0, tpx = 0, tpy = 0;
  const A = '92,227,223', B = '25,195,204';

  /* Traces from the core to every node, routed along u then v, as polylines in plane units. */
  const traces = NODES.slice(1).map((n) => [[5, 5], [n.u, 5], [n.u, n.v]] as Array<[number, number]>);
  const packets = Array.from({ length: 26 }, (_, i) => ({ tr: i % traces.length, k: Math.random(), sp: 0.12 + Math.random() * 0.18, dir: i % 3 === 0 ? -1 : 1 }));

  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(w / 19.5, h / 17.5);
    ox = w / 2; oy = h / 2 - 0.6 * S;
  };
  /* World (u, v, z) to screen. The plane's centre sits at the origin. */
  const P = (u: number, v: number, z: number, dx = 0): [number, number] => [ox + dx + (u - v) * C30 * S, oy + ((u - 5) + (v - 5)) * S30 * S + 5 * S30 * S - z * S];

  const poly = (pts: Array<[number, number]>, fill: string | null, stroke: string | null, lw = 1) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  };
  const box = (u: number, v: number, bw: number, bd: number, z: number, bh: number, a: number, hot: number, dx: number) => {
    const top = [P(u, v, z + bh, dx), P(u + bw, v, z + bh, dx), P(u + bw, v + bd, z + bh, dx), P(u, v + bd, z + bh, dx)];
    const fu = [P(u + bw, v, z, dx), P(u + bw, v + bd, z, dx), P(u + bw, v + bd, z + bh, dx), P(u + bw, v, z + bh, dx)];
    const fv = [P(u, v + bd, z, dx), P(u + bw, v + bd, z, dx), P(u + bw, v + bd, z + bh, dx), P(u, v + bd, z + bh, dx)];
    poly(fu, `rgba(${B},${(0.1 + hot * 0.2) * a})`, `rgba(${A},${0.25 * a})`, 0.8);
    poly(fv, `rgba(${B},${(0.05 + hot * 0.12) * a})`, `rgba(${A},${0.2 * a})`, 0.8);
    poly(top, `rgba(${A},${(0.07 + hot * 0.3) * a})`, `rgba(${A},${(0.55 + hot * 0.4) * a})`, 1);
  };
  const plane = (z: number, a: number, dx: number, label: string) => {
    const c = [P(0, 0, z, dx), P(10, 0, z, dx), P(10, 10, z, dx), P(0, 10, z, dx)];
    poly(c, `rgba(${A},${0.035 * a})`, `rgba(${A},${0.32 * a})`, 1);
    ctx.beginPath();
    for (let i = 1; i < 10; i++) {
      const [x1, y1] = P(i, 0, z, dx), [x2, y2] = P(i, 10, z, dx); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      const [x3, y3] = P(0, i, z, dx), [x4, y4] = P(10, i, z, dx); ctx.moveTo(x3, y3); ctx.lineTo(x4, y4);
    }
    ctx.strokeStyle = `rgba(${A},${0.06 * a})`; ctx.lineWidth = 1; ctx.stroke();
    /* Label running along the plane's front-left edge, just outside it */
    const [lx, ly] = P(0.3, 10, z, dx);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.atan2(S30, C30));
    ctx.font = `600 ${Math.max(9.5, S * 0.42)}px ${getComputedStyle(canvas).fontFamily}`;
    ctx.fillStyle = `rgba(${A},${0.3 + 0.65 * a})`;
    ctx.textAlign = 'left';
    ctx.fillText(label, 0, 16);
    ctx.restore();
  };

  const layoutAt = (time: number): Rect[] => {
    const per = 3.6, cyc = time / per, i = ((Math.floor(cyc) % LAYOUTS.length) + LAYOUTS.length) % LAYOUTS.length, f = cyc - Math.floor(cyc);
    const a = LAYOUTS[i], b = LAYOUTS[(i + 1) % LAYOUTS.length];
    return a.map((r, j) => {
      const k = ease(Math.min(1, Math.max(0, (f - 0.62 - j * 0.02) / 0.3)));
      return r.map((x, q) => x + (b[j][q] - x) * k) as Rect;
    });
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    px += (tpx - px) * 0.06; py += (tpy - py) * 0.06;
    const zT = 4.4 + p.lift * 1.6 + py * 0.25, zA = 0;
    const dT = px * 10, dA = -px * 6;
    const aT = p.theme, aA = p.app;

    /* Engine layer */
    plane(zA, aA, dA, 'ENGINE · CUSTOM APP');
    ctx.lineCap = 'round';
    traces.forEach((tr) => {
      ctx.beginPath();
      tr.forEach(([u, v], i) => { const [x, y] = P(u, v, zA + 0.02, dA); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.strokeStyle = `rgba(${A},${0.3 * aA})`; ctx.lineWidth = 1.4; ctx.stroke();
    });
    packets.forEach((pk) => {
      const tr = traces[pk.tr];
      const l1 = Math.abs(tr[1][0] - tr[0][0]), l2 = Math.abs(tr[2][1] - tr[1][1]), L = l1 + l2 || 1;
      const d = (pk.dir > 0 ? pk.k : 1 - pk.k) * L;
      const [u, v] = d < l1 ? [tr[0][0] + Math.sign(tr[1][0] - tr[0][0]) * d, 5] : [tr[1][0], tr[1][1] + Math.sign(tr[2][1] - tr[1][1]) * (d - l1)];
      const [x, y] = P(u, v, zA + 0.05, dA);
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${A},${0.95 * aA})`; ctx.fill();
    });
    NODES.map((n, i) => ({ n, i })).sort((a, b) => a.n.u + a.n.v - (b.n.u + b.n.v)).forEach(({ n, i }) => {
      const pulse = i === 0 ? 0.4 + 0.3 * Math.sin(t * 2.2) : 0.15 + 0.15 * Math.sin(t * 1.6 + i);
      box(n.u - n.s / 2, n.v - n.s / 2, n.s, n.s, zA, i === 0 ? 0.9 : 0.45, aA, pulse, dA);
      if (n.label && aA > 0.5) {
        const [x, y] = P(n.u + n.s / 2, n.v - n.s / 2, zA + (i === 0 ? 0.9 : 0.45), dA);
        ctx.font = `600 ${Math.max(9, S * 0.36)}px ${getComputedStyle(canvas).fontFamily}`;
        ctx.fillStyle = `rgba(237,244,246,${(aA - 0.5) * 1.6})`;
        ctx.textAlign = 'left';
        ctx.fillText(n.label.toUpperCase(), x + 8, y - 4);
      }
    });

    /* Beams rise from engine nodes into the theme blocks they power */
    const rects = layoutAt(t);
    const L = p.link;
    BEAMS.forEach(([ni, bi], k) => {
      const n = NODES[ni], r = rects[bi];
      const [x1, y1] = P(n.u, n.v, zA + (ni === 0 ? 0.9 : 0.45), dA);
      const [x2, y2] = P(r[0] + r[2] / 2, r[1] + r[3] / 2, zT, dT);
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, `rgba(${A},${0.05 * L})`); g.addColorStop(0.5, `rgba(${A},${0.5 * L})`); g.addColorStop(1, `rgba(${A},${0.08 * L})`);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      ctx.strokeStyle = g; ctx.lineWidth = 1 + L; ctx.stroke();
      for (let j = 0; j < 3; j++) {
        const f = (t * 0.45 + k * 0.27 + j / 3) % 1;
        ctx.beginPath(); ctx.arc(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, 1.6 + L * 1.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${A},${Math.sin(f * Math.PI) * L})`; ctx.fill();
      }
    });

    /* Storefront layer, drawn back to front */
    plane(zT, aT, dT, 'STOREFRONT · CUSTOM THEME');
    const hot = new Set(BEAMS.map(([, b]) => b));
    rects.map((r, i) => ({ r, i })).sort((a, b) => a.r[0] + a.r[2] / 2 + a.r[1] + a.r[3] / 2 - (b.r[0] + b.r[2] / 2 + b.r[1] + b.r[3] / 2)).forEach(({ r, i }) => {
      const bh = HEIGHT[KIND[i]] * (1 + 0.18 * Math.sin(t * 1.3 + i * 0.9));
      const heat = hot.has(i) ? L * (0.5 + 0.5 * Math.sin(t * 2 + i)) : 0;
      box(r[0], r[1], r[2], r[3], zT, bh, aT, heat, dT);
    });
  };

  const loop = (now: number) => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    t += dt;
    packets.forEach((pk) => { pk.k = (pk.k + pk.sp * dt) % 1; });
    draw();
    if (running) raf = requestAnimationFrame(loop);
  };

  size();
  draw();

  return {
    params: p,
    resize: () => { size(); draw(); },
    pointer: (x: number, y: number) => { tpx = x; tpy = y; },
    start: () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    stop: () => { running = false; cancelAnimationFrame(raf); },
    renderOnce: draw,
  };
}
