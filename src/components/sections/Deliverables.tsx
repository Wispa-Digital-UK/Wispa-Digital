'use client';

import { useRef } from 'react';
import { gsap, useGSAP, splitReveal, reducedMotion } from '@/lib/gsap';
import { deliverables } from '@/lib/content';

const KIND: Record<string, string> = { brand: 'Identity', web: 'Experience', commerce: 'Commerce', campaign: 'Campaigns', ai: 'Intelligence', content: 'Production' };
const Sig = () => (
  <svg viewBox="0 0 40 30" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3.4">
    <path d="M3 9.5a24 24 0 0 1 34 0" /><path d="M9.5 15.5a15 15 0 0 1 21 0" /><path d="M15.5 21.5a6.5 6.5 0 0 1 9 0" /><circle cx="20" cy="26.5" r="2" fill="currentColor" stroke="none" />
  </svg>
);

/* A small looping scene per deliverable. Sizes are in em, where 1em is 1% of the stage's shorter side. */
function Scene({ k }: { k: string }) {
  switch (k) {
    case 'brand':
      return (
        <div className="sc sc-brand">
          <svg className="sc-brand__guides" viewBox="0 0 200 140" fill="none">
            <circle cx="100" cy="66" r="52" /><circle cx="100" cy="66" r="34" /><circle cx="100" cy="66" r="16" />
            <path d="M20 66h160M100 4v124M48 14l104 104M152 14 48 118" />
          </svg>
          <span className="sc-brand__mark"><Sig /></span>
          <span className="sc-brand__sw"><i /><i /><i /><i /></span>
          <span className="sc-brand__type">Aa</span>
        </div>
      );
    case 'web':
      return (
        <div className="sc sc-web">
          <div className="sc-web__frame">
            <div className="sc-web__bar"><i /><i /><i /></div>
            <div className="sc-web__grid"><b className="sc-web__hero" /><b /><b /><b /><b /><b /><b /></div>
          </div>
        </div>
      );
    case 'commerce':
      return (
        <div className="sc sc-shop">
          <div className="sc-shop__view">
            <div className="sc-shop__track">
              {[0, 1, 2, 3, 0, 1].map((t, i) => (
                <div key={i} className={`sc-shop__p sc-shop__p--${t}`}>
                  <span className="sc-shop__img"><i className="b" /><i className="s" /><i className="a1" /><i className="a2" /></span>
                  <b /><em />
                </div>
              ))}
            </div>
          </div>
          <span className="sc-shop__dot" />
          <span className="sc-shop__bag">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
            <span className="sc-shop__badge"><span><i>1</i><i>2</i><i>3</i><i>1</i></span></span>
          </span>
        </div>
      );
    case 'campaign':
      return (
        <div className="sc sc-camp">
          {['story', 'square', 'land'].map((f) => (
            <div key={f} className={`sc-camp__f sc-camp__f--${f}`}>
              <span className="sc-camp__orb" /><b /><em /><span className="sc-camp__sig"><Sig /></span>
            </div>
          ))}
        </div>
      );
    case 'ai':
      return (
        <div className="sc sc-chat">
          <div className="sc-chat__m sc-chat__m--user"><b /><b /></div>
          <div className="sc-chat__m sc-chat__m--typing"><i /><i /><i /></div>
          <div className="sc-chat__m sc-chat__m--bot"><span className="sc-chat__av"><Sig /></span><b /><b /><b /><span className="sc-chat__src"><em /><em /></span></div>
        </div>
      );
    default:
      return (
        <div className="sc sc-feed">
          <span className="sc-feed__line" />
          <span className="sc-feed__ring"><Sig /></span>
          {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`sc-feed__it sc-feed__it--${i % 3}`} style={{ animationDelay: `${-i * 1.1}s` }}><i /></span>)}
        </div>
      );
  }
}

/** Pinned on desktop: vertical scroll drives the rail sideways. Swipe rail on touch. */
export default function Deliverables() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector('.h2'));
      /* Scenes only animate while the section is on screen */
      const io = new IntersectionObserver(([e]) => el.classList.toggle('is-live', e.isIntersecting));
      io.observe(el);
      if (reducedMotion()) return () => io.disconnect();
      const rail = el.querySelector<HTMLElement>('.dl-rail')!;
      const cards = el.querySelectorAll<HTMLElement>('.dl-card');
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1001px)', () => {
        const dist = () => rail.scrollWidth - window.innerWidth + parseFloat(getComputedStyle(rail).paddingLeft);
        const tween = gsap.to(rail, {
          x: () => -dist(), ease: 'none',
          scrollTrigger: { trigger: el.querySelector('.dl-pin'), start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
        });
        cards.forEach((c) => {
          const st = { trigger: c, containerAnimation: tween, start: 'left 100%', end: 'left 55%', scrub: true };
          gsap.fromTo(c, { y: 70, rotate: 2.5 }, { y: 0, rotate: 0, ease: 'none', scrollTrigger: st });
          gsap.fromTo(c.querySelector('.dl-stage'), { clipPath: 'inset(18% 12% 18% 12% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', ease: 'none', scrollTrigger: st });
          gsap.fromTo(c.querySelector('.sc'), { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: st });
        });
        gsap.to(el.querySelector('.dl-count span'), { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el.querySelector('.dl-pin'), start: 'top top', end: () => `+=${dist()}`, scrub: true } });
      });
      /* Spotlight that follows the pointer across each card */
      const offs: Array<() => void> = [];
      cards.forEach((c) => {
        const inner = c.querySelector<HTMLElement>('.dl-card__in')!;
        const move = (e: PointerEvent) => { const r = inner.getBoundingClientRect(); inner.style.setProperty('--mx', `${e.clientX - r.left}px`); inner.style.setProperty('--my', `${e.clientY - r.top}px`); };
        inner.addEventListener('pointermove', move);
        offs.push(() => inner.removeEventListener('pointermove', move));
      });
      return () => { io.disconnect(); mm.revert(); offs.forEach((f) => f()); };
    },
    { scope: root },
  );

  return (
    <section className="deliverables" ref={root} aria-labelledby="dl-h">
      <div className="dl-pin">
        <div className="wrap dl-head">
          <p className="index"><b>06</b><span className="index__t">What we make</span></p>
          <h2 className="h2" id="dl-h">From defining idea to every detail that ships.</h2>
          <div className="dl-count" aria-hidden="true"><span /></div>
        </div>
        <div className="dl-rail">
          {deliverables.map((d, i) => (
            <article key={d.title} className="dl-card">
              <div className="dl-card__in ink">
                <div className="dl-stage" aria-hidden="true"><Scene k={d.icon} /></div>
                <div className="dl-body">
                  <div className="dl-meta"><span>0{i + 1}</span><span>{KIND[d.icon]}</span></div>
                  <h3>{d.title}</h3>
                  <p>{d.text}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
