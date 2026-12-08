'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { useGSAP, splitReveal, batchReveal, reducedMotion } from '@/lib/gsap';
import { createPageArt, type ArtVariant } from '@/lib/pageArt';

type Props = { crumb: string; index: string; label: string; title: React.ReactNode; lead: string; art: ArtVariant; children?: React.ReactNode };

/** Hero for the inner pages: breadcrumb, label, big headline, lead, actions and a generative canvas for the page. */
export default function PageHero({ crumb, index, label, title, lead, art, children }: Props) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector('.phero__title'), { immediate: true, delay: 0.15 });
      batchReveal(el);
      const canvas = el.querySelector<HTMLCanvasElement>('.phero__art')!;
      const a = createPageArt(canvas, art);
      const reduce = reducedMotion();
      const ro = new ResizeObserver(() => a.resize()); ro.observe(canvas);
      const io = new IntersectionObserver(([e]) => (e.isIntersecting && !reduce ? a.start() : a.stop()));
      io.observe(canvas);
      const move = (e: PointerEvent) => a.pointer(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
      window.addEventListener('pointermove', move);
      return () => { ro.disconnect(); io.disconnect(); a.stop(); window.removeEventListener('pointermove', move); };
    },
    { scope: root },
  );

  return (
    <section className="phero" ref={root} aria-labelledby="page-title">
      <div className="wrap phero__grid">
        <div className="phero__copy">
          <nav className="phero__crumb" aria-label="Breadcrumb" data-reveal><Link href="/">Wispa</Link><span aria-hidden="true">/</span><span aria-current="page">{crumb}</span></nav>
          <p className="index" data-reveal><b>{index}</b><span className="index__t">{label}</span></p>
          <h1 className="display phero__title" id="page-title">{title}</h1>
          <p className="lead phero__lead" data-reveal>{lead}</p>
          {children && <div className="phero__actions" data-reveal>{children}</div>}
        </div>
        <div className="phero__vis" aria-hidden="true">
          <canvas className="phero__art" />
        </div>
      </div>
    </section>
  );
}
