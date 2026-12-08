'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { gsap, ScrollTrigger, useGSAP, splitReveal, batchReveal, reducedMotion } from '@/lib/gsap';
import { departmentsDetail } from '@/lib/content';
import { Arrow } from '../Icons';
import Roll from '../Roll';

/** Services page: the five departments. A sticky index on the left follows the department in view. */
export default function Departments() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector('.h2'));
      batchReveal(el);
      const blocks = el.querySelectorAll<HTMLElement>('.dept');
      blocks.forEach((b, i) => ScrollTrigger.create({ trigger: b, start: 'top 55%', end: 'bottom 55%', onToggle: (st) => st.isActive && setActive(i) }));
      if (reducedMotion()) return;
      blocks.forEach((b) => {
        gsap.fromTo(b.querySelector('.dept__num'), { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: b, start: 'top 90%', end: 'top 45%', scrub: true } });
        gsap.from(b.querySelectorAll('.dept__items li'), { y: 24, autoAlpha: 0, stagger: 0.05, duration: 0.9, scrollTrigger: { trigger: b, start: 'top 70%', once: true, toggleActions: 'play play none none' } });
      });
    },
    { scope: root },
  );

  return (
    <section className="sec depts" id="departments" ref={root} aria-labelledby="dept-h">
      <div className="wrap">
        <div className="head">
          <p className="index" data-reveal><b>01</b><span className="index__t">Departments</span></p>
          <h2 className="h2" id="dept-h">Every discipline a brand needs, <em>in one room.</em></h2>
          <p className="lead" data-reveal>Each department is strong on its own. The point is that they plan together, so the website, the content, the search work and the AI all pull in the same direction.</p>
        </div>
        <div className="depts__grid">
          <nav className="depts__index" aria-label="Departments">
            {departmentsDetail.map((d, i) => (
              <a key={d.key} href={`#${d.key}`} className={i === active ? 'on' : ''}><small>{d.n}</small>{d.name}<i /></a>
            ))}
          </nav>
          <div className="depts__list">
            {departmentsDetail.map((d) => (
              <article key={d.key} id={d.key} className="dept">
                <span className="dept__num" aria-hidden="true">{d.n}</span>
                <p className="dept__line">{d.line}</p>
                <h3>{d.name}</h3>
                <p className="dept__text">{d.text}</p>
                <ul className="dept__items">{d.items.map((x) => <li key={x}>{x}</li>)}</ul>
                <Link className="link" href="/contact"><Roll text={`Talk to us about ${d.name.length <= 3 ? d.name : d.name.toLowerCase()}`} /> <Arrow /></Link>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
