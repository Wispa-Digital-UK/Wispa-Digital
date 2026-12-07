'use client';

import { useRef } from 'react';
import { gsap, SplitText, useGSAP, reducedMotion, batchReveal } from '@/lib/gsap';

/** Statement that lights up word by word as you scroll, with a seal that turns with you. */
export default function Thesis({ n = '02' }: { n?: string }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      batchReveal(el);
      if (reducedMotion()) return;
      const split = SplitText.create(el.querySelector('.thesis__text')!, { type: 'words', wordsClass: 'thesis__w' });
      gsap.fromTo(split.words, { opacity: 0.14 }, {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: el.querySelector('.thesis__text'), start: 'top 78%', end: 'bottom 42%', scrub: 0.6 },
      });
      gsap.to('.seal__ring', { rotate: 360, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1 } });
      return () => split.revert();
    },
    { scope: root },
  );

  return (
    <section className="sec thesis" ref={root} aria-labelledby="thesis-h">
      <div className="wrap thesis__grid">
        <p className="index" data-reveal><b>{n}</b><span className="index__t">What makes Wispa different</span></p>
        <div className="thesis__copy">
          <h2 className="thesis__text" id="thesis-h">
            The digital world doesn’t need another agency producing disconnected deliverables. It needs a team that can see the whole system.
          </h2>
          <p className="lead" data-reveal>
            What the brand promises, what the product delivers, how technology enables it and where intelligence creates leverage. We work across all four at once.
          </p>
        </div>
        <div className="seal" aria-hidden="true" data-reveal>
          <svg className="seal__ring" viewBox="0 0 200 200">
            <defs><path id="seal-path" d="M100,100 m-84,0 a84,84 0 1,1 168,0 a84,84 0 1,1 -168,0" /></defs>
            {/* textLength fits the phrase to the full circumference, so the loop closes evenly */}
            <text textLength="526" lengthAdjust="spacing"><textPath href="#seal-path" textLength="526" lengthAdjust="spacing">STRATEGY · DESIGN · TECHNOLOGY · AI · ONE TEAM ·</textPath></text>
          </svg>
          <svg className="seal__ticks" viewBox="0 0 200 200"><circle cx="100" cy="100" r="68" /></svg>
          <span className="seal__core">
            <svg viewBox="0 0 40 30" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3.2">
              <path className="seal__arc seal__arc--1" d="M15.5 21.5a6.5 6.5 0 0 1 9 0" />
              <path className="seal__arc seal__arc--2" d="M9.5 15.5a15 15 0 0 1 21 0" />
              <path className="seal__arc seal__arc--3" d="M3 9.5a24 24 0 0 1 34 0" />
              <circle cx="20" cy="26.5" r="2" fill="currentColor" stroke="none" />
            </svg>
          </span>
        </div>
      </div>
    </section>
  );
}
