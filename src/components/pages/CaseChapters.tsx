'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { gsap, useGSAP, batchReveal, reducedMotion } from '@/lib/gsap';
import { caseStudies } from '@/lib/content';
import CaseArt from '../CaseArt';
import { Arrow } from '../Icons';
import Roll from '../Roll';

/** Case studies page: one long chapter per engagement, the visual alternating sides. */
export default function CaseChapters() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      batchReveal(el);
      if (reducedMotion()) return;
      el.querySelectorAll<HTMLElement>('.chap').forEach((c) => {
        const art = c.querySelector('.chap__art');
        gsap.fromTo(art, { clipPath: 'inset(8% 8% 8% 8% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: c, start: 'top 95%', end: 'top 35%', scrub: 0.5 } });
        gsap.fromTo(c.querySelector('.chap__no'), { yPercent: 60 }, { yPercent: -30, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    },
    { scope: root },
  );

  return (
    <section className="sec chaps" ref={root} aria-label="Case studies">
      <div className="wrap">
        {caseStudies.map((c, i) => (
          <article key={c.id} id={c.id} className={`chap${i % 2 ? ' chap--flip' : ''}`} aria-labelledby={`${c.id}-h`}>
            <div className="chap__art">
              {c.art === 'isf'
                ? <video className="chap__video" autoPlay muted loop playsInline preload="metadata" poster="/work/isf/before-poster.jpg" aria-label="Interior Shop Fitters before and after slider, from the website design">
                    <source src="/work/isf/before.webm" type="video/webm" /><source src="/work/isf/before.mp4" type="video/mp4" />
                  </video>
                : <div className={`art art--${c.art}`}><CaseArt kind={c.art} active /></div>}
            </div>
            <div className="chap__copy">
              <span className="chap__no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div className="chap__meta" data-reveal><span>{c.client}</span><span>{c.kind}</span></div>
              <h2 id={`${c.id}-h`} data-reveal>{c.title}</h2>
              <p className="chap__text" data-reveal>{c.text}</p>
              <dl className="chap__facts" data-reveal>
                <div><dt>Scope</dt><dd>{c.scope.join(' · ')}</dd></div>
                <div><dt>Departments</dt><dd>{c.disciplines.join(' · ')}</dd></div>
              </dl>
              <Link className="link" href="/contact" data-reveal><Roll text="Discuss a similar project" /> <Arrow /></Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
