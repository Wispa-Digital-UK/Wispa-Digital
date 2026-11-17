'use client';

import { useRef } from 'react';
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from '@/lib/gsap';
import { engagements } from '@/lib/content';
import { Arrow } from '../Icons';
import Roll from '../Roll';

export default function Engagements() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector('.h2'));
      batchReveal(el);
      if (reducedMotion()) return;
      /* Spotlight that follows the pointer inside each card */
      const offs: Array<() => void> = [];
      el.querySelectorAll<HTMLElement>('.eng').forEach((c) => {
        const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); };
        c.addEventListener('pointermove', move);
        offs.push(() => c.removeEventListener('pointermove', move));
      });
      gsap.from('.eng', { y: 80, autoAlpha: 0, stagger: 0.12, duration: 1.3, scrollTrigger: { trigger: '.eng-grid', start: 'top 85%', once: true } });
      return () => offs.forEach((f) => f());
    },
    { scope: root },
  );

  return (
    <section className="sec engagements" ref={root} aria-labelledby="eng-h">
      <div className="wrap">
        <div className="head">
          <p className="index" data-reveal><b>07</b><span className="index__t">Ways to engage</span></p>
          <h2 className="h2" id="eng-h">Start where the pressure is highest.</h2>
        </div>
        <div className="eng-grid">
          {engagements.map((e) => (
            <article key={e.title} className={`eng${e.featured ? ' eng--featured' : ''}`}>
              <span className="eng__tag">{e.tag}</span>
              <h3>{e.title}</h3>
              <p>{e.text}</p>
              <ul>{e.items.map((x) => <li key={x}>{x}</li>)}</ul>
              <a className={e.featured ? 'btn btn--sm' : 'btn btn--sm btn--ghost'} href="#contact" data-magnetic><Roll text={e.cta} /><span className="arrow"><Arrow /></span></a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
