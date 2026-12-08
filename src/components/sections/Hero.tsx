'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { gsap, ScrollTrigger, SplitText, useGSAP, reducedMotion } from '@/lib/gsap';
import { departments } from '@/lib/content';
import type { SculptureApi } from '@/lib/sculpture';
import { Arrow, Signal } from '../Icons';
import Roll from '../Roll';

const HOLD = 5.2; // seconds each department holds before the next

function readVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#5ce3df';
}
function hexToRgb(h: string) {
  const m = h.replace('#', '').match(/.{2}/g);
  return m ? m.map((x) => parseInt(x, 16)).join(',') : '92,227,223';
}

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0); // 0 = the Wispa signal, 1–5 = departments
  const api = useRef<{ go: (i: number, byUser?: boolean) => void } | null>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const reduce = reducedMotion();
      const field = el.querySelector<HTMLCanvasElement>('.hero__field')!;
      const gl = el.querySelector<HTMLCanvasElement>('.hero__gl')!;
      const stage = el.querySelector<HTMLElement>('.sculpt__stage')!;
      const ctx = field.getContext('2d')!;
      let sculpture: SculptureApi | null = null;
      let destroyed = false;

      /* ── Dot field, lit by the pointer ── */
      let w = 0, h = 0, dpr = 1, accent = '92,227,223', fg = '237,244,246';
      let mx = -999, my = -999, sx = -999, sy = -999, raf = 0, running = false, visible = true;
      const colours = () => { accent = hexToRgb(readVar('--accent')); fg = hexToRgb(readVar('--fg')); };
      const drawField = () => {
        ctx.clearRect(0, 0, w, h);
        sx += (mx - sx) * 0.08; sy += (my - sy) * 0.08;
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
        dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        const r = field.getBoundingClientRect();
        w = r.width; h = r.height;
        field.width = w * dpr; field.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        sculpture?.resize(); place();
        if (!running) { drawField(); sculpture?.renderOnce(); }
      };
      const setRunning = (on: boolean) => {
        on = on && !reduce;
        if (on === running) return;
        running = on;
        if (on) { raf = requestAnimationFrame(loop); sculpture?.start(); } else { cancelAnimationFrame(raf); sculpture?.stop(); }
      };

      colours(); size(); drawField();
      const ro = new ResizeObserver(size); ro.observe(el);
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(visible && !document.hidden); });
      io.observe(el);
      const onVis = () => setRunning(visible && !document.hidden);
      document.addEventListener('visibilitychange', onVis);

      /* ── Department cycle ── */
      let current = 0, user = 0;
      let hold: gsap.core.Tween | null = null;
      const bars = Array.from(el.querySelectorAll<HTMLElement>('.sculpt__bar b'));
      const morphTween = (o: { value: number }, done: () => void) => gsap.to(o, { value: 1, duration: 2.6, ease: 'none', onComplete: done });
      const next = () => go(current >= departments.length ? 1 : current + 1);
      const go = (i: number, byUser = false) => {
        if (byUser) user = performance.now();
        hold?.kill();
        gsap.set(bars, { scaleX: 0 });
        if (i !== current) {
          current = i;
          setActive(i);
          sculpture?.morph(i, morphTween, reduce);
          const desc = el.querySelector('.sculpt__desc span');
          if (desc && !reduce) gsap.fromTo(desc, { yPercent: 110 }, { yPercent: 0, duration: 1.1, delay: 0.25 });
        }
        if (reduce || i === 0) return;
        // A user's choice holds longer before the cycle resumes.
        hold = gsap.fromTo(bars[i - 1], { scaleX: 0 }, { scaleX: 1, duration: byUser ? HOLD * 2 : HOLD, ease: 'none', onComplete: next });
      };
      api.current = { go };

      /* ── Pointer ── */
      const onMove = (e: PointerEvent) => {
        const r = field.getBoundingClientRect();
        mx = e.clientX - r.left; my = e.clientY - r.top;
        sculpture?.pointer(e.clientX - r.left, e.clientY - r.top);
      };
      const onLeave = () => { mx = -999; my = -999; sculpture?.leave(); };
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);

      /* ── Intro ── */
      const title = el.querySelector('.hero__title')!;
      const split = SplitText.create(title, { type: 'lines,words', mask: 'lines', linesClass: 'split-line' });
      const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
      intro
        .from(split.words, { yPercent: 118, rotate: 3, transformOrigin: '0% 100%', duration: 1.5, stagger: 0.055 })
        .from('.hero__eyebrow', { autoAlpha: 0, y: 14, duration: 1.1 }, 0.1)
        .from('.hero__bottom > *', { autoAlpha: 0, y: 24, duration: 1.2, stagger: 0.1 }, 0.5)
        .from('.sculpt__ui > *', { autoAlpha: 0, y: 18, duration: 1.2, stagger: 0.08 }, 1.1)
        .from('.hero__foot > *', { autoAlpha: 0, y: 12, duration: 1, stagger: 0.08 }, 1);
      let assembled = false;
      const assemble = () => {
        if (!sculpture || assembled || !introStarted) return;
        assembled = true;
        if (reduce) { sculpture.uniforms.uP.value = 1; sculpture.renderOnce(); return; }
        gsap.to(sculpture.uniforms.uP, { value: 1, duration: 3.2, ease: 'none', delay: 0.15 });
        gsap.delayedCall(4.2, () => { if (current === 0 && performance.now() - user > 1000) go(1); });
      };
      let introStarted = false;
      const play = () => { introStarted = true; intro.play(); assemble(); };
      if (reduce) { intro.progress(1); introStarted = true; }
      else if ((window as unknown as { __introDone?: boolean }).__introDone) play();
      else window.addEventListener('wispa:intro', play, { once: true });

      /* ── WebGL, loaded after first paint ── */
      import('@/lib/sculpture').then(({ createSculpture }) => {
        if (destroyed) return;
        try {
          const small = window.matchMedia('(max-width: 1000px)').matches;
          sculpture = createSculpture(gl, 'ink', small ? 9000 : 16000);
          sculpture.resize(); place();
          el.classList.add('has-gl');
          if (running) sculpture.start(); else sculpture.renderOnce();
          if (reduce) { sculpture.uniforms.uP.value = 1; sculpture.renderOnce(); }
          assemble();
        } catch {
          el.classList.add('no-gl');
        }
      });

      /* ── Scroll: copy lifts away, particles disperse ── */
      if (!reduce) {
        gsap.to('.hero__copy', { yPercent: -16, autoAlpha: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.sculpt__ui', { y: -40, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.sculpt__ui', start: 'top 30%', end: 'bottom top', scrub: true } });
        const sc = { v: 0 };
        gsap.to(sc, { v: 1, ease: 'none', onUpdate: () => sculpture?.scatter(sc.v), scrollTrigger: { trigger: stage, start: 'center 45%', end: 'bottom top', scrub: 0.6 } });
      }
      ScrollTrigger.refresh();

      return () => {
        destroyed = true;
        setRunning(false); sculpture?.destroy(); ro.disconnect(); io.disconnect(); hold?.kill();
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('wispa:intro', play);
        el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); split.revert();
      };
    },
    { scope: root },
  );

  const d = active > 0 ? departments[active - 1] : null;
  return (
    <section className="hero" id="top" ref={root} aria-labelledby="hero-title">
      <canvas className="hero__field" aria-hidden="true" />
      <canvas className="hero__gl" aria-hidden="true" />
      <div className="wrap hero__grid">
        <div className="hero__copy">
          <p className="index hero__eyebrow"><b><Signal className="sig-mini" /></b><span className="index__t">Independent agency · Islamabad to worldwide</span></p>
          <h1 className="hero__title display" id="hero-title">
            Built for attention. Engineered for <em>growth.</em>
          </h1>
          <div className="hero__bottom">
            <p className="lead">We unite strategy, brand, digital products, engineering, growth and applied AI into one senior team.</p>
            <div className="hero__actions">
              <Link className="btn" href="/contact" data-magnetic><Roll text="Build with Wispa" /><span className="arrow"><Arrow /></span></Link>
              <a className="link" href="#work"><Roll text="See our work" /> <Arrow dir="s" /></a>
            </div>
          </div>
        </div>
        <div className="sculpt">
          <div className="sculpt__stage" aria-hidden="true"><Signal className="sculpt__fallback" /></div>
          <div className="sculpt__ui">
            <div className="sculpt__head">
              <span className="sculpt__label">{d ? `0${active} / 0${departments.length}` : 'Five departments'}</span>
              <p className="sculpt__desc" aria-live="polite"><span key={active}>{d ? d.text : 'One senior team, one signal.'}</span></p>
            </div>
            <ol className="sculpt__tabs" aria-label="Departments">
              {departments.map((dep, i) => (
                <li key={dep.name}>
                  <button
                    type="button"
                    className={active === i + 1 ? 'is-on' : ''}
                    aria-pressed={active === i + 1}
                    onClick={() => api.current?.go(i + 1, true)}
                    onPointerEnter={(e) => { if (e.pointerType === 'mouse') api.current?.go(i + 1, true); }}
                  >
                    <span className="sculpt__name">{dep.name}</span>
                    <span className="sculpt__bar" aria-hidden="true"><b /></span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      <div className="wrap hero__foot">
        <span className="hero__status"><i />Available for select projects</span>
        <span className="hero__scroll">Scroll to explore<span className="hero__mouse"><i /></span></span>
      </div>
    </section>
  );
}
