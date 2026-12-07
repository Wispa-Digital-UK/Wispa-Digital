'use client';

import { useRef } from 'react';
import { gsap, useGSAP, reducedMotion } from '@/lib/gsap';
import { Signal } from './Icons';

/** Short intro: the signal draws in, a counter runs, the curtain lifts. Fires `wispa:intro` when done. */
export default function Loader() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const el = ref.current!;
    const done = () => { (window as unknown as { __introDone?: boolean }).__introDone = true; window.dispatchEvent(new Event('wispa:intro')); };
    if (reducedMotion() || sessionStorage.getItem('wispa-intro')) {
      el.style.display = 'none';
      done();
      return;
    }
    sessionStorage.setItem('wispa-intro', '1');
    const arcs = el.querySelectorAll('path');
    const count = el.querySelector<HTMLElement>('.loader__count')!;
    const n = { v: 0 };
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from(arcs, { drawSVG: 0, opacity: 0, scale: 0.6, transformOrigin: '50% 100%', stagger: { each: 0.12, from: 'end' }, duration: 0.9 })
      .to(n, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: () => { count.textContent = String(Math.round(n.v)).padStart(3, '0'); } }, 0)
      .to(el.querySelector('.loader__bar i'), { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0)
      .to(el.querySelector('.loader__inner'), { yPercent: -30, autoAlpha: 0, duration: 0.7, ease: 'power3.in' }, 1.15)
      .to(el, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut', onStart: done }, 1.35)
      .set(el, { display: 'none' });
  });

  return (
    <div className="loader" ref={ref} aria-hidden="true">
      <div className="loader__inner">
        <Signal className="loader__sig" />
        <div className="loader__bar"><i /></div>
        <div className="loader__meta"><span>Wispa / Digital</span><span className="loader__count">000</span></div>
      </div>
    </div>
  );
}
