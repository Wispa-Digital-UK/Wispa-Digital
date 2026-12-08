/* Generative canvases for the inner-page heroes, one variant per page. 2D canvas, aqua on ink,
   pausing when off screen. Each one says something about its page:
   services: five departments orbiting one core
   work: a field of tiles, the work, rippling as one system
   about: particles that keep assembling into the Wispa signal
   careers: separate people drifting together into one team
   contact: a signal sent out in rings across a field of dots */

export type ArtVariant = 'services' | 'work' | 'about' | 'careers' | 'contact';

const TAU = Math.PI * 2;
const A = '92,227,223';
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

type Frame = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, px: number, py: number) => void;

function services(): Frame {
  const names = ['Design', 'Development', 'Content', 'SEO', 'AI'];
  const nodes = names.map((n, i) => ({ n, a: (i / 5) * TAU, r: 0.62 + (i % 2) * 0.16, sp: 0.16 + i * 0.025, tilt: 0.42 + (i % 3) * 0.12 }));
  return (ctx, w, h, t, px, py) => {
    const cx = w / 2 + px * 20, cy = h / 2 + py * 14, R = Math.min(w, h) * 0.42;
    // orbit paths
    nodes.forEach((nd) => {
      ctx.beginPath(); ctx.ellipse(cx, cy, R * nd.r, R * nd.r * nd.tilt, -0.35 + px * 0.2, 0, TAU);
      ctx.strokeStyle = `rgba(${A},0.12)`; ctx.lineWidth = 1; ctx.stroke();
    });
    const pts = nodes.map((nd) => {
      const a = nd.a + t * nd.sp, rot = -0.35 + px * 0.2;
      const ex = Math.cos(a) * R * nd.r, ey = Math.sin(a) * R * nd.r * nd.tilt;
      const x = cx + ex * Math.cos(rot) - ey * Math.sin(rot), y = cy + ex * Math.sin(rot) + ey * Math.cos(rot);
      return { x, y, z: Math.sin(a), nd };
    });
    // beams from the core
    pts.forEach((p, i) => {
      const g = ctx.createLinearGradient(cx, cy, p.x, p.y);
      g.addColorStop(0, `rgba(${A},0.5)`); g.addColorStop(1, `rgba(${A},0.05)`);
      ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke();
      const q = (t * 0.5 + i * 0.2) % 1;
      ctx.fillStyle = `rgba(200,255,252,${Math.sin(q * Math.PI)})`;
      ctx.beginPath(); ctx.arc(cx + (p.x - cx) * q, cy + (p.y - cy) * q, 2, 0, TAU); ctx.fill();
    });
    // core
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.5);
    halo.addColorStop(0, `rgba(25,195,204,0.35)`); halo.addColorStop(1, 'rgba(25,195,204,0)');
    ctx.fillStyle = halo; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#5ce3df';
    [0.17, 0.11, 0.055].forEach((rr, j) => {
      ctx.globalAlpha = 0.4 + 0.6 * clamp(Math.sin(t * 3 - j * 0.7) * 0.5 + 0.5);
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy + R * 0.05, R * rr, Math.PI * 1.22, Math.PI * 1.78); ctx.stroke();
    });
    ctx.globalAlpha = 1; ctx.fillStyle = '#5ce3df'; ctx.beginPath(); ctx.arc(cx, cy + R * 0.05, 3, 0, TAU); ctx.fill();
    // nodes, back to front
    pts.sort((a, b) => a.z - b.z).forEach((p) => {
      const s = 0.7 + (p.z + 1) * 0.3;
      ctx.fillStyle = `rgba(4,7,12,0.9)`; ctx.strokeStyle = `rgba(${A},${0.5 + p.z * 0.4})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 9 * s, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5ce3df'; ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * s, 0, TAU); ctx.fill();
      ctx.font = `600 ${11 * s}px ${getComputedStyle(document.body).fontFamily}`;
      ctx.fillStyle = `rgba(237,244,246,${0.45 + p.z * 0.45})`; ctx.textAlign = 'left';
      ctx.fillText(p.nd.n.toUpperCase(), p.x + 16 * s, p.y + 4);
    });
  };
}

function work(): Frame {
  const C = 16, R = 11;
  return (ctx, w, h, t, px, py) => {
    const cell = Math.min(w / (C + 4), h / (R + 6)), cx = w / 2, cy = h * 0.52;
    const yaw = -0.5 + px * 0.3, tilt = 0.55 + py * 0.08;
    const tiles: Array<[number, number, number, number, number]> = [];
    for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) {
      const u = i - (C - 1) / 2, v = j - (R - 1) / 2;
      const d = Math.hypot(u, v);
      const wave = Math.sin(d * 0.7 - t * 1.6) * 0.5 + 0.5;
      const sweep = Math.max(0, 1 - Math.abs(((u + t * 3) % (C + 8)) - C / 2 + 4) / 2.2);
      const x = u * Math.cos(yaw) - v * Math.sin(yaw), z = u * Math.sin(yaw) + v * Math.cos(yaw);
      tiles.push([cx + x * cell, cy + z * cell * tilt - wave * cell * 1.1, z, wave, sweep]);
    }
    tiles.sort((a, b) => a[2] - b[2]).forEach(([x, y, z, wave, sweep]) => {
      const s = cell * 0.78, a = 0.12 + wave * 0.35 + sweep * 0.5;
      ctx.fillStyle = `rgba(${A},${a * 0.5})`; ctx.strokeStyle = `rgba(${A},${0.2 + a * 0.6})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y - s * tilt * 0.5); ctx.lineTo(x + s * 0.5, y); ctx.lineTo(x, y + s * tilt * 0.5); ctx.lineTo(x - s * 0.5, y); ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (sweep > 0.6) { ctx.fillStyle = `rgba(200,255,252,${sweep - 0.4})`; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
      void z;
    });
  };
}

function about(): Frame {
  const N = 900;
  // targets along the signal mark: three arcs and a dot
  const target = (i: number): [number, number] => {
    const k = i / N;
    if (k < 0.94) {
      const arc = Math.floor(k / 0.3133), f = (k - arc * 0.3133) / 0.3133;
      const r = [1, 0.66, 0.32][arc], a = Math.PI * 1.2 + f * Math.PI * 0.6;
      return [Math.cos(a) * r, 0.3 + Math.sin(a) * r];
    }
    const a = Math.random() * TAU, r = Math.random() * 0.07;
    return [Math.cos(a) * r, 0.3 + Math.sin(a) * r];
  };
  const P = Array.from({ length: N }, (_, i) => { const [tx, ty] = target(i); return { tx, ty, sx: (Math.random() - 0.5) * 3, sy: (Math.random() - 0.5) * 2, ph: Math.random() * TAU, j: (Math.random() - 0.5) * 0.04 }; });
  return (ctx, w, h, t, px, py) => {
    const S = Math.min(w, h) * 0.38, cx = w / 2 + px * 24, cy = h / 2 + py * 16;
    const cyc = (t % 9) / 9, form = ease(clamp((cyc - 0.08) / 0.32)) * (1 - ease(clamp((cyc - 0.72) / 0.24)));
    P.forEach((p) => {
      const dx = p.sx + Math.sin(t * 0.3 + p.ph) * 0.25, dy = p.sy + Math.cos(t * 0.27 + p.ph) * 0.2;
      const x = cx + (dx + (p.tx + p.j - dx) * form) * S, y = cy + (dy + (p.ty + p.j - dy) * form) * S;
      const a = 0.25 + form * 0.6 + 0.15 * Math.sin(t * 3 + p.ph);
      ctx.fillStyle = `rgba(${A},${clamp(a)})`; ctx.fillRect(x - 1, y - 1, 2, 2);
    });
    if (form > 0.6) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 1.3);
      g.addColorStop(0, `rgba(25,195,204,${(form - 0.6) * 0.35})`); g.addColorStop(1, 'rgba(25,195,204,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
  };
}

function careers(): Frame {
  const N = 64;
  const P = Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.04, vy: (Math.random() - 0.5) * 0.04, ring: (i / N) * TAU }));
  let last = 0;
  return (ctx, w, h, t, px, py) => {
    const dt = clamp(t - last, 0, 0.05); last = t;
    const cx = w / 2 + px * 20, cy = h / 2 + py * 14, R = Math.min(w, h) * 0.34;
    const cyc = (t % 10) / 10, join = ease(clamp((cyc - 0.15) / 0.3)) * (1 - ease(clamp((cyc - 0.75) / 0.2)));
    const pos = P.map((p) => {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1;
      const a = p.ring + t * 0.15;
      const rx = cx + Math.cos(a) * R, ry = cy + Math.sin(a) * R * 0.92;
      return [p.x * w + (rx - p.x * w) * join, p.y * h + (ry - p.y * h) * join] as [number, number];
    });
    const link = Math.min(w, h) * (0.16 + join * 0.06);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const d = Math.hypot(pos[i][0] - pos[j][0], pos[i][1] - pos[j][1]);
      if (d < link) { ctx.strokeStyle = `rgba(${A},${(1 - d / link) * 0.35})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pos[i][0], pos[i][1]); ctx.lineTo(pos[j][0], pos[j][1]); ctx.stroke(); }
    }
    pos.forEach(([x, y], i) => {
      ctx.fillStyle = i % 9 === 0 ? '#c8fffc' : `rgba(${A},0.85)`;
      ctx.beginPath(); ctx.arc(x, y, i % 9 === 0 ? 3.4 : 2.2, 0, TAU); ctx.fill();
    });
    if (join > 0.5) {
      ctx.strokeStyle = `rgba(${A},${(join - 0.5) * 0.5})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.12, R * 1.03, 0, 0, TAU); ctx.stroke();
    }
  };
}

function contact(): Frame {
  return (ctx, w, h, t, px, py) => {
    const cx = w * 0.5 + px * 24, cy = h * 0.5 + py * 16, gap = 22, maxR = Math.hypot(w, h) * 0.6;
    const waves = [0, 1, 2, 3].map((k) => ((t * 0.32 + k / 4) % 1) * maxR);
    for (let x = gap / 2; x < w; x += gap) for (let y = gap / 2; y < h; y += gap) {
      const d = Math.hypot(x - cx, y - cy);
      let hit = 0; waves.forEach((r) => { hit = Math.max(hit, 1 - Math.abs(d - r) / 26); });
      hit = clamp(hit) * clamp(1 - d / maxR);
      const push = hit * 5, ux = (x - cx) / (d || 1), uy = (y - cy) / (d || 1);
      ctx.fillStyle = `rgba(${A},${0.08 + hit * 0.85})`;
      const s = 1.3 + hit * 1.8;
      ctx.fillRect(x + ux * push - s / 2, y + uy * push - s / 2, s, s);
    }
    waves.forEach((r) => { ctx.strokeStyle = `rgba(${A},${clamp(1 - r / maxR) * 0.35})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); });
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90);
    halo.addColorStop(0, 'rgba(25,195,204,0.5)'); halo.addColorStop(1, 'rgba(25,195,204,0)');
    ctx.fillStyle = halo; ctx.fillRect(cx - 90, cy - 90, 180, 180);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#5ce3df'; ctx.lineWidth = 3.4;
    [26, 17, 8].forEach((r, j) => { ctx.globalAlpha = 0.45 + 0.55 * clamp(Math.sin(t * 3 - j * 0.6) * 0.5 + 0.5); ctx.beginPath(); ctx.arc(cx, cy + 12, r, Math.PI * 1.22, Math.PI * 1.78); ctx.stroke(); });
    ctx.globalAlpha = 1; ctx.fillStyle = '#5ce3df'; ctx.beginPath(); ctx.arc(cx, cy + 12, 3, 0, TAU); ctx.fill();
  };
}

const MAKE: Record<ArtVariant, () => Frame> = { services, work, about, careers, contact };

export function createPageArt(canvas: HTMLCanvasElement, variant: ArtVariant) {
  const ctx = canvas.getContext('2d')!;
  const frame = MAKE[variant]();
  let w = 0, h = 0, raf = 0, running = false, t = 0, last = 0, px = 0, py = 0, tx = 0, ty = 0;
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const draw = () => { ctx.clearRect(0, 0, w, h); frame(ctx, w, h, t, px, py); };
  const loop = (now: number) => {
    t += clamp((now - last) / 1000, 0, 0.05); last = now;
    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
    draw();
    if (running) raf = requestAnimationFrame(loop);
  };
  size(); t = 2; draw();
  return {
    resize: () => { size(); draw(); },
    pointer: (x: number, y: number) => { tx = x; ty = y; },
    start: () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    stop: () => { running = false; cancelAnimationFrame(raf); },
  };
}
