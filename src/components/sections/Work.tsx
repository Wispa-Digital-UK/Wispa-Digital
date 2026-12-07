'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from '@/lib/gsap';
import { cases } from '@/lib/content';
import { Arrow } from '../Icons';
import CaseArt from '../CaseArt';
import Roll from '../Roll';

export default function Work() {
  const root = useRef<HTMLElement>(null);
  const [idx, setIdx] = useState(0);
  const busy = useRef(false);

  const go = (next: number) => {
    const el = root.current;
    if (!el || busy.current) return;
    const n = (next + cases.length) % cases.length;
    if (n === idx) return;
    const dir = next > idx || (idx === cases.length - 1 && n === 0 && next !== idx - 1) ? 1 : -1;
    const all = el.querySelectorAll<HTMLElement>('.case');
    const out = all[idx], inn = all[n];
    if (reducedMotion()) { setIdx(n); return; }
    busy.current = true;
    gsap.set(inn, { zIndex: 2, visibility: 'visible' });
    gsap.set(out, { zIndex: 1 });
    const tl = gsap.timeline({ onComplete: () => { gsap.set(out, { visibility: 'hidden', clearProps: 'clipPath' }); busy.current = false; } });
    tl.fromTo(inn, { clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0%)', duration: 1.15, ease: 'expo.inOut' })
      .fromTo(inn.querySelectorAll('.case__copy > *'), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.06 }, 0.45)
      .fromTo(inn.querySelector('.art'), { scale: 1.12 }, { scale: 1, duration: 1.6 }, 0)
      .to(out.querySelector('.art'), { xPercent: -12 * dir, duration: 1.15, ease: 'expo.inOut' }, 0)
      .set(out.querySelector('.art'), { xPercent: 0 });
    setIdx(n);
  };

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector('.h2'));
      batchReveal(el);
    },
    { scope: root },
  );

  return (
    <section className="sec work" id="work" ref={root} aria-labelledby="work-h">
      <div className="wrap">
        <div className="head work__head">
          <p className="index" data-reveal><b>05</b><span className="index__t">Selected engagements</span></p>
          <h2 className="h2" id="work-h">Work designed to keep working.</h2>
          <div className="work__ctrl" data-reveal>
            <button type="button" aria-label="Previous case" onClick={() => go(idx - 1)}><Arrow dir="w" /></button>
            <span aria-live="polite"><b>0{idx + 1}</b> / 0{cases.length}</span>
            <button type="button" aria-label="Next case" onClick={() => go(idx + 1)}><Arrow dir="e" /></button>
            <Link className="link work__all" href="/case-studies"><Roll text="All case studies" /> <Arrow /></Link>
          </div>
        </div>
        <div className="cases" data-reveal data-cursor="Next" onClick={(e) => { if (!(e.target as Element).closest('a,button')) go(idx + 1); }}>
          {cases.map((c, i) => (
            <article key={c.client} className={`case${i === idx ? ' is-on' : ''}`} aria-hidden={i !== idx} style={{ visibility: i === idx ? 'visible' : 'hidden' }}>
              <div className="case__copy">
                <div className="case__meta"><span>{c.client}</span><i>{c.kind}</i></div>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
                <ul>{c.items.map((x) => <li key={x}>{x}</li>)}</ul>
                <Link className="link" href="/contact" tabIndex={i === idx ? 0 : -1}><Roll text={c.cta} /> <Arrow /></Link>
              </div>
              <div className="case__art"><div className={`art art--${c.art}`}><CaseArt kind={c.art} active={i === idx} /></div></div>
            </article>
          ))}
          <div className="cases__progress" aria-hidden="true"><span style={{ transform: `scaleX(${(idx + 1) / cases.length})` }} /></div>
        </div>
      </div>
    </section>
  );
}
