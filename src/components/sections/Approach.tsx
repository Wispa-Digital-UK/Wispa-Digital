'use client';

import { useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP, splitReveal, batchReveal, reducedMotion } from '@/lib/gsap';
import { steps } from '@/lib/content';

/** Steps open as they reach the middle of the screen; the rail fills with scroll. */
export default function Approach({ n = '07' }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector('.h2'));
      batchReveal(el);
      const list = el.querySelector('.ap-list')!;
      if (reducedMotion()) return;
      gsap.fromTo('.ap-rail span', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: list, start: 'top 60%', end: 'bottom 60%', scrub: 0.6 } });
      el.querySelectorAll<HTMLElement>('.ap-step').forEach((s, i) => {
        ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 60%', onToggle: (self) => self.isActive && setActive(i) });
      });
      gsap.fromTo('.ap-big', { yPercent: 10 }, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    },
    { scope: root },
  );

  return (
    <section className="sec approach" id="approach" ref={root} aria-labelledby="ap-h">
      <div className="wrap ap-grid">
        <div className="ap-side">
          <p className="index" data-reveal><b>{n}</b><span className="index__t">How we work</span></p>
          <h2 className="h2" id="ap-h">Enough process to create certainty. Enough freedom to create something new.</h2>
          <div className="ap-big" aria-hidden="true">0{active + 1}</div>
        </div>
        <div className="ap-main">
          <div className="ap-rail" aria-hidden="true"><span /></div>
          <ol className="ap-list">
            {steps.map((s, i) => (
              <li key={s.title} className={`ap-step${i === active ? ' is-on' : ''}${i < active ? ' is-done' : ''}`} data-reveal>
                <button type="button" aria-expanded={i === active} onClick={() => setActive(i)}>
                  <span className="ap-step__n">0{i + 1}</span>
                  <h3>{s.title}</h3>
                  <i>{s.time}</i>
                </button>
                <div className="ap-step__body">
                  <div className="ap-step__in">
                    <p>{s.text}</p>
                    <ul>{s.items.map((x) => <li key={x}>{x}</li>)}</ul>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
