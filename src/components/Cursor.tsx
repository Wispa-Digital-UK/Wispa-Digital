'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap';

/** Dot + trailing ring. Grows over links and buttons; shows a label over [data-cursor]. */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const dot = el.querySelector<HTMLElement>('.cursor__dot')!;
    const ring = el.querySelector<HTMLElement>('.cursor__ring')!;
    const label = ring.querySelector<HTMLElement>('b')!;
    const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.55, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: 0.55, ease: 'power3' });

    const move = (e: PointerEvent) => {
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      el.classList.remove('is-hidden');
      const t = e.target as Element | null;
      const drag = t?.closest('[data-cursor]');
      const link = t?.closest('a, button, summary, [role="tab"]');
      el.classList.toggle('is-drag', !!drag);
      el.classList.toggle('is-link', !drag && !!link);
      label.textContent = drag ? drag.getAttribute('data-cursor') || '' : '';
    };
    const leave = () => el.classList.add('is-hidden');
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div className="cursor is-hidden" ref={ref} aria-hidden="true">
      <span className="cursor__dot" />
      <span className="cursor__ring"><b /></span>
    </div>
  );
}
