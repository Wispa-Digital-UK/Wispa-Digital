'use client';

import { useRef } from 'react';
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from '@/lib/gsap';

/* DRAFT descriptions: written to explain the four principles already on the site. Confirm before launch. */
const ITEMS = [
  ['Clear thinking before decoration', 'We find the real problem behind the brief before anyone opens a design tool, so the work has a reason to exist.'],
  ['Real work, visible early', 'You see prototypes, drafts and builds from the first weeks, not a big reveal at the end.'],
  ['Technology in the creative conversation', 'Developers and AI specialists sit in the room from day one, so ideas are designed to be built.'],
  ['Capability that stays with your team', 'Systems, documentation and handover that leave your team stronger, whether or not we stay on.'],
];

/** About and careers: the four working principles as large numbered rows. */
export default function Principles({ n = '03', label = 'How we work', title }: { n?: string; label?: string; title: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector('.h2'));
      batchReveal(el);
      if (reducedMotion()) return;
      el.querySelectorAll<HTMLElement>('.prin__row').forEach((r) => {
        gsap.fromTo(r.querySelector('.prin__bar'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: r, start: 'top 85%', end: 'top 45%', scrub: true } });
      });
    },
    { scope: root },
  );
  return (
    <section className="sec prin" ref={root} aria-labelledby={`prin-h-${n}`}>
      <div className="wrap">
        <div className="head">
          <p className="index" data-reveal><b>{n}</b><span className="index__t">{label}</span></p>
          <h2 className="h2" id={`prin-h-${n}`}>{title}</h2>
        </div>
        <ol className="prin__list">
          {ITEMS.map(([t, d], i) => (
            <li key={t} className="prin__row" data-reveal>
              <span className="prin__bar" aria-hidden="true" />
              <span className="prin__n">0{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
