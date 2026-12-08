'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from '@/lib/gsap';
import { pricing } from '@/lib/content';
import { Arrow } from '../Icons';
import Roll from '../Roll';

type Mode = keyof typeof pricing;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const MODES: Array<{ key: Mode; label: string }> = [{ key: 'build', label: 'Shopify builds' }, { key: 'monthly', label: 'Monthly partnership' }];

/** Price that rolls digit by digit when it changes, like an odometer. */
function Odo({ value }: { value: string }) {
  const chars = Array.from(value).reverse();
  return (
    <span className="odo" aria-label={`£${value}`}>
      <span className="odo__cur" aria-hidden="true">£</span>
      <span className="odo__digits" aria-hidden="true">
        {chars.map((c, i) => /\d/.test(c)
          ? <span key={`d${i}`} className="odo__d" style={{ '--n': Number(c), '--k': i } as React.CSSProperties}><span>{DIGITS.map((d) => <i key={d}>{d}</i>)}</span></span>
          : <span key={`s${i}`} className="odo__s">{c}</span>).reverse()}
      </span>
    </span>
  );
}

export default function Pricing() {
  const root = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<Mode>('build');

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector('.h2'));
      batchReveal(el);
      if (reducedMotion()) return;
      gsap.fromTo('.price', { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.1, duration: 1.1, scrollTrigger: { trigger: '.price-grid', start: 'top 85%', once: true, toggleActions: 'play play none none' } });
      const offs: Array<() => void> = [];
      el.querySelectorAll<HTMLElement>('.price').forEach((c) => {
        const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); };
        c.addEventListener('pointermove', move);
        offs.push(() => c.removeEventListener('pointermove', move));
      });
      return () => offs.forEach((f) => f());
    },
    { scope: root },
  );

  const switchTo = (m: Mode) => {
    if (m === mode) return;
    setMode(m);
    if (reducedMotion() || !root.current) return;
    gsap.fromTo(root.current.querySelectorAll('.price__swap'), { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.05, ease: 'power3.out' });
  };

  const plans = pricing[mode];
  return (
    <section className="sec pricing" id="pricing" ref={root} aria-labelledby="price-h">
      <div className="wrap">
        <div className="head">
          <p className="index" data-reveal><b>09</b><span className="index__t">Pricing</span></p>
          <h2 className="h2" id="price-h">Clear starting points. <em>Scoped to you.</em></h2>
          <p className="lead" data-reveal>Every project is quoted after a short discovery call. These are typical starting points so you can plan with confidence.</p>
        </div>
        <div className="price-toggle" role="radiogroup" aria-label="Pricing type" style={{ '--i': mode === 'build' ? 0 : 1 } as React.CSSProperties} data-reveal>
          <span className="price-toggle__pill" aria-hidden="true" />
          {MODES.map((m) => (
            <button key={m.key} type="button" role="radio" aria-checked={mode === m.key} className={mode === m.key ? 'on' : ''} onClick={() => switchTo(m.key)}>{m.label}</button>
          ))}
        </div>
        <div className="price-grid">
          {plans.map((p, i) => (
            <article key={i} className={`price${p.featured ? ' price--featured ink' : ''}`}>
              <div className="price__top">
                <h3 className="price__swap">{p.name}</h3>
                {p.featured && <span className="price__tag">{p.tag}</span>}
              </div>
              <p className="price__text price__swap">{p.text}</p>
              <div className="price__amount">
                <span className="price__from">From</span>
                <Odo value={p.price} />
                <span className="price__unit price__swap">{p.unit}</span>
              </div>
              <ul className="price__list">{p.items.map((x) => <li key={x} className="price__swap">{x}</li>)}</ul>
              <Link className={p.featured ? 'btn btn--sm' : 'btn btn--sm btn--ghost'} href="/contact" data-magnetic><Roll text="Get a quote" /><span className="arrow"><Arrow /></span></Link>
            </article>
          ))}
        </div>
        <div className="price-note" data-reveal>
          <p><span className="price-note__dot" aria-hidden="true" />Prices exclude VAT. Larger catalogues, integrations and custom features are scoped individually.</p>
          <Link className="link" href="/contact"><Roll text="Book a free discovery call" /><Arrow /></Link>
        </div>
      </div>
    </section>
  );
}
