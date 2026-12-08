/* Particle sculpture for the hero.
   One set of particles reforms into a shape per department: the Wispa signal,
   then Design, Development, Content, SEO and AI. Particles travel on staggered,
   noise-bent paths between shapes, lean away from the pointer and disperse on scroll. */

import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending,
  PerspectiveCamera, Points, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, Plane, Raycaster,
} from 'three';

export type Theme = 'ink' | 'paper';
export const SHAPES = ['signal', 'design', 'development', 'content', 'seo', 'ai'] as const;

const TAU = Math.PI * 2;
const rnd = (a = -1, b = 1) => a + Math.random() * (b - a);
/** Gaussian-ish jitter, so tubes and surfaces have soft edges rather than hard ones. */
const soft = (s: number) => (Math.random() + Math.random() + Math.random() - 1.5) * s * 0.9;

function fill(n: number, f: (i: number, out: Vector3) => void) {
  const a = new Float32Array(n * 3);
  const v = new Vector3();
  for (let i = 0; i < n; i++) { f(i, v); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }
  return a;
}

/* ── Shapes, all roughly within a unit sphere ── */
function signal(n: number) {
  // Three arcs and a dot, as in the logo. Points are shared by arc length.
  const arcs = [0.34, 0.66, 0.98];
  const a0 = Math.PI * 0.24, a1 = Math.PI * 0.76, cy = -0.52;
  const lens = arcs.map((r) => r * (a1 - a0));
  const dotShare = 0.08, total = lens.reduce((s, l) => s + l, 0);
  return fill(n, (i, v) => {
    const u = i / n;
    if (u < dotShare) {
      const r = Math.cbrt(Math.random()) * 0.11, th = rnd(0, TAU), ph = Math.acos(rnd());
      v.set(r * Math.sin(ph) * Math.cos(th), cy + r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th) * 0.8);
      return;
    }
    let k = (u - dotShare) / (1 - dotShare) * total, j = 0;
    while (j < 2 && k > lens[j]) { k -= lens[j]; j++; }
    const a = a0 + (k / lens[j]) * (a1 - a0);
    const w = 0.075; // tube radius
    const r = arcs[j] + soft(w);
    v.set(Math.cos(a) * r, cy + Math.sin(a) * r, soft(w * 1.4));
  });
}

function design(n: number) {
  // Torus with a light inner haze.
  const R = 0.66, r = 0.27;
  return fill(n, (_, v) => {
    const u = rnd(0, TAU), w = rnd(0, TAU), rr = r * (Math.random() < 0.82 ? 1 : Math.sqrt(Math.random()));
    v.set((R + rr * Math.cos(w)) * Math.cos(u), rr * Math.sin(w), (R + rr * Math.cos(w)) * Math.sin(u));
  });
}

function development(n: number) {
  // A lattice: grid lines through a cube, the structure of a build.
  const steps = [-1, -0.5, 0, 0.5, 1];
  const lines: Array<[number, number, number]> = [];
  for (let ax = 0; ax < 3; ax++) for (const a of steps) for (const b of steps) lines.push([ax, a, b]);
  const s = 0.6;
  return fill(n, (i, v) => {
    const [ax, a, b] = lines[i % lines.length];
    const t = rnd(-1, 1), j = 0.012;
    const p = [0, 0, 0];
    p[ax] = t; p[(ax + 1) % 3] = a; p[(ax + 2) % 3] = b;
    v.set(p[0] * s + soft(j), p[1] * s + soft(j), p[2] * s + soft(j));
  });
}

function content(n: number) {
  // A flowing sheet; the shader moves it as a wave.
  const side = Math.ceil(Math.sqrt(n));
  return fill(n, (i, v) => {
    const x = ((i % side) / (side - 1)) * 2 - 1, z = (Math.floor(i / side) / (side - 1)) * 2 - 1;
    v.set(x * 1.05, 0, z * 1.05);
  });
}

function seo(n: number) {
  // Three strands spiralling upward and outward: climbing.
  return fill(n, (i, v) => {
    const strand = i % 3, t = Math.pow(Math.random(), 0.85);
    const a = t * TAU * 2.2 + (strand * TAU) / 3;
    const r = 0.16 + t * 0.72, w = 0.05 + t * 0.03;
    v.set(Math.cos(a) * r + soft(w), -0.95 + t * 1.9 + soft(w), Math.sin(a) * r + soft(w));
  });
}

function ai(n: number) {
  // An organic, folded sphere around a dense core: a mind, not a ball.
  return fill(n, (i, v) => {
    if (Math.random() < 0.22) {
      const r = Math.pow(Math.random(), 2) * 0.42;
      const th = rnd(0, TAU), ph = Math.acos(rnd());
      v.set(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
      return;
    }
    const y = 1 - (2 * (i + 0.5)) / n, rad = Math.sqrt(1 - y * y), th = i * 2.399963;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad;
    const fold = 0.13 * Math.sin(x * 5.1 + 1.3) * Math.sin(y * 4.3 - 0.7) * Math.sin(z * 4.7 + 2.1) + 0.05 * Math.sin(y * 13);
    const r = 0.82 + fold + soft(0.018);
    v.set(x * r, y * r, z * r);
  });
}

function burst(n: number) {
  return fill(n, (_, v) => {
    const r = 2.2 + Math.random() * 2.6, th = rnd(0, TAU), ph = Math.acos(rnd());
    v.set(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
  });
}

/* Per-shape pose: tilt (x), base turn (y), scale. */
const POSE: Record<(typeof SHAPES)[number], [number, number, number]> = {
  signal: [0.12, 0, 1.08],
  design: [0.95, 0, 1.05],
  development: [0.5, 0.6, 1.0],
  content: [0.62, 0.3, 1.0],
  seo: [0.18, 0, 1.0],
  ai: [0.2, 0, 1.08],
};

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const VERT = /* glsl */ `
attribute vec3 aFrom;
attribute vec3 aTo;
attribute float aRand;
attribute float aSize;
uniform float uP, uTime, uScatter, uSize, uScale, uWaveA, uWaveB, uFlow;
uniform vec3 uMouse;
varying float vAlpha, vMix, vGlow;
${NOISE}
float ease(float t){return t<.5?4.*t*t*t:1.-pow(-2.*t+2.,3.)/2.;}
void main(){
  float p = ease(clamp((uP - aRand * .42) / .58, 0., 1.));
  vec3 pos = mix(aFrom, aTo, p);
  float transit = sin(p * 3.14159);
  vec3 q = pos * 1.25 + uTime * .16;
  vec3 n = vec3(snoise(q), snoise(q + 17.3), snoise(q + 41.7));
  pos += n * (uFlow + transit * .5);
  float wave = mix(uWaveA, uWaveB, p);
  pos.y += wave * (.13 * sin(pos.x * 3.6 + uTime * 1.1) * cos(pos.z * 2.8 + uTime * .8) + .05 * sin(pos.z * 7. - uTime * 1.6));
  pos *= 1. + uScatter * (.5 + aRand * 1.6);
  vec4 world = modelMatrix * vec4(pos, 1.);
  vec3 dm = world.xyz - uMouse;
  float f = smoothstep(.62, 0., length(dm.xy));
  world.xy += normalize(dm.xy + 1e-4) * f * .2;
  world.z += f * .25;
  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;
  // Depth of field: particles away from the focal plane grow soft and faint.
  vec3 centre = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
  float depth = world.z - centre.z;
  float dof = clamp(abs(depth - .15) * 1.15, 0., 1.4) + uScatter * .45;
  gl_PointSize = min(uSize * aSize * uScale / -mv.z * (1. + dof * 1.3) * (1. + f * .5), 26.);
  vAlpha = (.3 + .7 * smoothstep(-1.3, .8, depth)) / (1. + dof * 2.4) * (1. - uScatter * .8);
  // Light from the upper left gives the form some volume.
  vec3 l = world.xyz - centre;
  vMix = clamp(.5 + (l.x * .35 - l.y * .45) / max(.001, length(modelMatrix[0].xyz)) * .55 + (aRand - .5) * .35, 0., 1.);
  vGlow = f;
}`;

const FRAG = /* glsl */ `
uniform vec3 uColA, uColB, uColC;
uniform float uOpacity;
varying float vAlpha, vMix, vGlow;
void main(){
  float r = length(gl_PointCoord - .5);
  if (r > .5) discard;
  float a = smoothstep(.5, .32, r) * .75 + smoothstep(.5, .0, r) * .25;
  vec3 col = mix(uColA, uColB, smoothstep(.2, .9, vMix));
  col = mix(col, uColC, vGlow * .85);
  gl_FragColor = vec4(col, a * vAlpha * uOpacity);
}`;

const PALETTE: Record<Theme, { a: string; b: string; c: string; opacity: number; additive: boolean; size: number }> = {
  ink: { a: '#8ff3ef', b: '#1f6f9e', c: '#ffffff', opacity: 1, additive: true, size: 11 },
  paper: { a: '#0fb2bb', b: '#0a1f38', c: '#0a9ea8', opacity: 0.92, additive: false, size: 10 },
};

export function createSculpture(canvas: HTMLCanvasElement, theme: Theme, count: number) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 0, 6);

  const targets = SHAPES.map((s) => ({ signal, design, development, content, seo, ai })[s](count));
  const geo = new BufferGeometry();
  const from = burst(count);
  const to = targets[0].slice();
  const rand = new Float32Array(count), size = new Float32Array(count);
  for (let i = 0; i < count; i++) { rand[i] = Math.random(); size[i] = 0.55 + Math.pow(Math.random(), 4) * 1.9; }
  geo.setAttribute('position', new BufferAttribute(to.slice(), 3));
  geo.setAttribute('aFrom', new BufferAttribute(from, 3));
  geo.setAttribute('aTo', new BufferAttribute(to, 3));
  geo.setAttribute('aRand', new BufferAttribute(rand, 1));
  geo.setAttribute('aSize', new BufferAttribute(size, 1));

  const uniforms = {
    uP: { value: 0 }, uTime: { value: 0 }, uScatter: { value: 0 }, uSize: { value: 14 }, uScale: { value: 1 },
    uWaveA: { value: 0 }, uWaveB: { value: 0 }, uFlow: { value: 0.03 },
    uMouse: { value: new Vector3(99, 99, 0) },
    uColA: { value: new Color() }, uColB: { value: new Color() }, uColC: { value: new Color() }, uOpacity: { value: 1 },
  };
  const material = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false, depthTest: false });
  const points = new Points(geo, material);
  points.frustumCulled = false;
  scene.add(points);

  /* State, eased toward targets each frame */
  let shape = 0, raf = 0, running = false, last = performance.now(), t = 0;
  const pose = { x: POSE.signal[0], y: 0, s: POSE.signal[2], spin: 0 };
  const goal = { x: pose.x, y: 0, s: pose.s };
  const anchor = { x: 0, y: 0, unit: 1 };
  const ptr = new Vector2(0, 0), ptrS = new Vector2(0, 0), mouse = new Vector3(99, 99, 0), mouseT = new Vector3(99, 99, 0);
  const ray = new Raycaster(), plane = new Plane(new Vector3(0, 0, 1), 0);
  let progressTween: { kill(): void } | null = null;
  let w = 1, h = 1, dpr = 1, radius = 250;

  const setTheme = (th: Theme) => {
    const p = PALETTE[th];
    uniforms.uColA.value.set(p.a); uniforms.uColB.value.set(p.b); uniforms.uColC.value.set(p.c);
    uniforms.uOpacity.value = p.opacity; uniforms.uSize.value = p.size;
    material.blending = p.additive ? AdditiveBlending : NormalBlending;
    material.needsUpdate = true;
  };
  setTheme(theme);

  /** Place the sculpture over a DOM box (relative to the canvas), sized by its width. */
  const place = (cx: number, cy: number, radiusPx: number) => {
    const vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const unit = vh / h; // world units per CSS pixel
    anchor.x = (cx - w / 2) * unit; anchor.y = -(cy - h / 2) * unit; anchor.unit = radiusPx * unit;
    radius = radiusPx;
    uniforms.uScale.value = dpr * Math.min(1.3, Math.max(0.6, radius / 250));
  };

  const resize = () => {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    uniforms.uScale.value = dpr * Math.min(1.3, Math.max(0.6, radius / 250));
  };

  const current = () => {
    // Where each particle is right now, so a morph can start mid-flight without jumping.
    const p = uniforms.uP.value, a = geo.getAttribute('aFrom').array as Float32Array, b = geo.getAttribute('aTo').array as Float32Array;
    const out = new Float32Array(a.length);
    for (let i = 0; i < count; i++) {
      let k = Math.min(1, Math.max(0, (p - rand[i] * 0.42) / 0.58));
      k = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      for (let c = 0; c < 3; c++) out[i * 3 + c] = a[i * 3 + c] + (b[i * 3 + c] - a[i * 3 + c]) * k;
    }
    return out;
  };

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
    uniforms.uTime.value = t;
    const e = 1 - Math.pow(0.0025, dt); // frame-rate independent smoothing
    ptrS.lerp(ptr, e * 0.9);
    pose.x += (goal.x - pose.x) * e * 0.8;
    pose.y += (goal.y - pose.y) * e * 0.8;
    pose.s += (goal.s - pose.s) * e * 0.8;
    points.position.set(anchor.x, anchor.y, 0);
    points.scale.setScalar(anchor.unit * pose.s);
    points.rotation.set(pose.x + Math.sin(t * 0.21) * 0.06 - ptrS.y * 0.32, pose.y + pose.spin + Math.sin(t * 0.17) * 0.32 + ptrS.x * 0.55, Math.sin(t * 0.13) * 0.03);
    mouse.lerp(mouseT, e * 1.2);
    uniforms.uMouse.value.copy(mouse);
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  };

  return {
    count: SHAPES.length,
    get shape() { return shape; },
    resize, place, setTheme,
    /** Morph to a shape. `tween` is supplied by the caller (GSAP), so timing stays in one system. */
    morph(i: number, tween: (o: { value: number }, done: () => void) => { kill(): void }, instant = false) {
      shape = i;
      const name = SHAPES[i];
      const [px, py, ps] = POSE[name];
      goal.x = px; goal.y = py; goal.s = ps;
      const fromNow = current();
      (geo.getAttribute('aFrom') as BufferAttribute).copyArray(fromNow).needsUpdate = true;
      (geo.getAttribute('aTo') as BufferAttribute).copyArray(targets[i]).needsUpdate = true;
      uniforms.uWaveA.value = uniforms.uWaveB.value;
      uniforms.uWaveB.value = name === 'content' ? 1 : 0;
      progressTween?.kill();
      if (instant) { uniforms.uP.value = 1; uniforms.uWaveA.value = uniforms.uWaveB.value; return; }
      uniforms.uP.value = 0;
      pose.spin -= Math.PI * 0.5; // a quarter turn while it reforms
      progressTween = tween(uniforms.uP, () => { uniforms.uWaveA.value = uniforms.uWaveB.value; });
    },
    pointer(x: number, y: number) {
      // x, y in CSS px relative to the canvas
      ptr.set((x / w) * 2 - 1, -((y / h) * 2 - 1));
      ray.setFromCamera(ptr, camera);
      const hit = new Vector3();
      if (ray.ray.intersectPlane(plane, hit)) mouseT.copy(hit);
    },
    leave() { ptr.set(0, 0); mouseT.set(99, 99, 0); },
    scatter(v: number) { uniforms.uScatter.value = v; },
    uniforms,
    start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    renderOnce() { frame(performance.now()); },
    destroy() { running = false; cancelAnimationFrame(raf); geo.dispose(); material.dispose(); renderer.dispose(); },
  };
}

export type SculptureApi = ReturnType<typeof createSculpture>;
