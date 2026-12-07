'use client';

import { useRef, type ReactNode } from 'react';
import { gsap, ScrollTrigger, useGSAP, reducedMotion } from '@/lib/gsap';
import { Star } from './Icons';

/** Endless strip that speeds up and reverses with scroll velocity. */
export default function Marquee({ items, speed = 60, className = '', render }: { items: string[]; speed?: number; className?: string; render?: (s: string) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const track = ref.current!.querySelector<HTMLElement>('.marquee__track')!;
    if (reducedMotion()) return;
    let x = 0, dir = 1, boost = 0, half = track.scrollWidth / 2;
    const measure = () => { half = track.scrollWidth / 2; };
    const ro = new ResizeObserver(measure); ro.observe(track);
    const st = ScrollTrigger.create({
      trigger: ref.current, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => { const v = self.getVelocity(); dir = v < 0 ? -1 : 1; boost = Math.min(Math.abs(v) / 240, 6); },
    });
    const tick = (_t: number, dt: number) => {
      boost *= 0.94;
      x -= ((speed * (1 + boost)) * dir * dt) / 1000;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      gsap.set(track, { x, skewX: -boost * dir * 1.2 });
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); ro.disconnect(); st.kill(); };
  });

  const set = (key: string) => (
    <div className="marquee__item" aria-hidden={key !== 'a'}>
      {items.map((s, i) => (
        <span key={key + i} className="marquee__unit">{render ? render(s) : s}<Star /></span>
      ))}
    </div>
  );

  return (
    <div className={`marquee ${className}`} ref={ref}>
      <div className="marquee__track">{set('a')}{set('b')}{set('c')}{set('d')}</div>
    </div>
  );
}
