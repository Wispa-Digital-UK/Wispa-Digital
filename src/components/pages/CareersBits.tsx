'use client';

import { useRef } from 'react';
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from '@/lib/gsap';
import { careers } from '@/lib/content';
import { Arrow } from '../Icons';
import Roll from '../Roll';

const APPLY = 'mailto:hello@wispadigital.com?subject=Careers%20at%20Wispa';

/** Careers: the disciplines we hire for. No open roles are claimed. */
export function Disciplines({ n = '03' }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => { splitReveal(root.current!.querySelector('.h2')); batchReveal(root.current!); }, { scope: root });
  return (
    <section className="sec feature hire" ref={root} aria-labelledby="hire-h">
      <div className="wrap">
        <div className="head">
          <p className="index" data-reveal><b>{n}</b><span className="index__t">Who we look for</span></p>
          <h2 className="h2" id="hire-h">Five disciplines. <em>One standard.</em></h2>
          <p className="lead" data-reveal>There are no open roles listed right now, but we are always glad to see great work in any of these disciplines.</p>
        </div>
        <ul className="hire__list">
          {careers.disciplines.map((d, i) => (
            <li key={d.name} data-reveal>
              <a href={`${APPLY}%20%E2%80%94%20${encodeURIComponent(d.name)}`}>
                <small>0{i + 1}</small><b>{d.name}</b><span>{d.roles}</span><i><Arrow /></i>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Careers: how applying works, as a four-step line that draws itself. */
export function Hiring({ n = '04' }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const el = root.current!;
    splitReveal(el.querySelector('.h2')); batchReveal(el);
    if (reducedMotion()) return;
    gsap.fromTo(el.querySelector('.steps__line i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el.querySelector('.steps'), start: 'top 80%', end: 'bottom 55%', scrub: true } });
  }, { scope: root });
  return (
    <section className="sec" ref={root} aria-labelledby="steps-h">
      <div className="wrap">
        <div className="head">
          <p className="index" data-reveal><b>{n}</b><span className="index__t">How hiring works</span></p>
          <h2 className="h2" id="steps-h">Four steps, <em>no runaround.</em></h2>
        </div>
        <div className="steps">
          <div className="steps__line" aria-hidden="true"><i /></div>
          <ol>
            {careers.steps.map((s, i) => (
              <li key={s.t} data-reveal><span>0{i + 1}</span><h3>{s.t}</h3><p>{s.d}</p></li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Careers: closing call to send work. */
export function Apply() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => { splitReveal(root.current!.querySelector('.h2')); batchReveal(root.current!); }, { scope: root });
  return (
    <section className="sec feature apply" ref={root} aria-labelledby="apply-h">
      <div className="wrap apply__in">
        <h2 className="h2 apply__h" id="apply-h">Show us what you’ve made, <em>and what you want to make next.</em></h2>
        <div className="apply__side" data-reveal>
          <a className="btn" href={APPLY} data-magnetic><Roll text="Send your work" /><span className="arrow"><Arrow /></span></a>
          <p>Write to <a className="link" href={APPLY}>hello@wispadigital.com</a> with a portfolio, a repo or a few pieces you’re proud of.</p>
        </div>
      </div>
    </section>
  );
}
