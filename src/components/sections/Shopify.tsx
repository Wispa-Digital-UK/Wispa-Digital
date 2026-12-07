'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP, splitReveal, batchReveal, reducedMotion } from '@/lib/gsap';
import { createShopArt } from '@/lib/shopifyArt';
import { shopify } from '@/lib/content';
import { Arrow } from '../Icons';
import Roll from '../Roll';

/* How the drawing looks in each state: theme layer, app layer, beams between them, and how far the theme lifts away. */
const LOOK = [
  { theme: 1, app: 0.32, link: 0.25, lift: 0 },
  { theme: 0.26, app: 1, link: 0.45, lift: 0.9 },
  { theme: 1, app: 1, link: 1, lift: 0.25 },
];

/** Wispa's Shopify speciality: custom themes and custom apps, presented as two layers of one system.
    Desktop pins and scroll moves Theme → App → Together; the switch jumps between them. */
export default function Shopify({ n = '01' }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const art = useRef<ReturnType<typeof createShopArt> | null>(null);
  const pinned = useRef<ScrollTrigger | null>(null);

  const go = (i: number) => {
    if (i === activeRef.current) return;
    activeRef.current = i;
    setActive(i);
    const a = art.current;
    if (!a) return;
    if (reducedMotion()) { Object.assign(a.params, LOOK[i]); a.renderOnce(); return; }
    gsap.to(a.params, { ...LOOK[i], duration: 1.4, ease: 'power3.inOut', overwrite: true });
  };
  const pick = (i: number) => {
    const st = pinned.current;
    if (!st) return go(i);
    const y = st.start + ((st.end - st.start) * i) / (shopify.length - 1);
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis;
    if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector('.h2'));
      batchReveal(el);
      const canvas = el.querySelector<HTMLCanvasElement>('.shop-art')!;
      const a = createShopArt(canvas);
      art.current = a;
      Object.assign(a.params, LOOK[0]);
      a.renderOnce();
      const reduce = reducedMotion();
      const ro = new ResizeObserver(() => a.resize()); ro.observe(canvas);
      const io = new IntersectionObserver(([e]) => (e.isIntersecting && !reduce ? a.start() : a.stop()));
      io.observe(canvas);
      const vis = el.querySelector<HTMLElement>('.shop-vis')!;
      const move = (e: PointerEvent) => { const r = vis.getBoundingClientRect(); a.pointer((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); };
      const leave = () => a.pointer(0, 0);
      vis.addEventListener('pointermove', move); vis.addEventListener('pointerleave', leave);
      const off = () => { ro.disconnect(); io.disconnect(); a.stop(); vis.removeEventListener('pointermove', move); vis.removeEventListener('pointerleave', leave); };
      if (reduce) return off;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1001px)', () => {
        const stage = el.querySelector<HTMLElement>('.shop-stage')!;
        const bar = el.querySelector<HTMLElement>('.shop-switch__bar i')!;
        const steps = shopify.length - 1;
        pinned.current = ScrollTrigger.create({
          trigger: stage,
          start: () => `top ${Math.max(84, (window.innerHeight - stage.offsetHeight) / 2 + 24)}px`,
          end: () => `+=${window.innerHeight * 0.75 * steps}`,
          pin: true, anticipatePin: 1, invalidateOnRefresh: true,
          snap: { snapTo: 1 / steps, duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: 'power2.inOut' },
          onUpdate: (self) => { gsap.set(bar, { scaleX: self.progress }); go(Math.round(self.progress * steps)); },
        });
        return () => { pinned.current = null; };
      });
      return () => { mm.revert(); off(); };
    },
    { scope: root },
  );

  return (
    <section className="sec shop" id="shopify" ref={root} aria-labelledby="shop-h">
      <div className="wrap">
        <div className="head shop-head">
          <p className="index" data-reveal><b>{n}</b><span className="index__t">Our speciality · Shopify</span></p>
          <h2 className="h2" id="shop-h">Shopify, built from the storefront <em>to the engine.</em></h2>
          <p className="lead" data-reveal>Custom themes and custom apps are what we do best. Commission either, or have one team build both as a single system.</p>
        </div>
        <div className="shop-stage">
          <div className="shop-copy">
            <div className="shop-switch" role="tablist" aria-label="Shopify services" style={{ '--i': active } as React.CSSProperties} data-reveal>
              <span className="shop-switch__pill" aria-hidden="true" />
              {shopify.map((s, i) => (
                <button key={s.key} type="button" role="tab" id={`shop-tab-${s.key}`} aria-selected={i === active} aria-controls={`shop-p-${s.key}`} className={i === active ? 'on' : ''} onClick={() => pick(i)}>
                  <span className="shop-switch__n">0{i + 1}</span>{s.tab}
                </button>
              ))}
              <span className="shop-switch__bar" aria-hidden="true"><i /></span>
            </div>
            <div className="shop-panels">
              {shopify.map((s, i) => (
                <div key={s.key} className={`shop-panel${i === active ? ' is-on' : ''}`} role="tabpanel" id={`shop-p-${s.key}`} aria-labelledby={`shop-tab-${s.key}`} aria-hidden={i !== active}>
                  <p className="shop-panel__kicker">{s.kicker}</p>
                  <h3>{s.title}</h3>
                  <p className="shop-panel__text">{s.text}</p>
                  <ul className="shop-panel__list">{s.items.map((x, j) => <li key={x} style={{ '--j': j } as React.CSSProperties}>{x}</li>)}</ul>
                  <div className="shop-panel__foot">
                    <span className="shop-panel__stack">{s.stack.join(' · ')}</span>
                    <Link className="btn btn--sm" href="/contact" data-magnetic tabIndex={i === active ? 0 : -1}><Roll text={s.cta} /><span className="arrow"><Arrow /></span></Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="shop-vis" aria-hidden="true" data-reveal>
            <canvas className="shop-art" />
            <div className="shop-vis__meta"><span>Wispa for Shopify</span><span>0{active + 1} / 03</span></div>
            <div className="shop-vis__legend">
              <span className={active !== 1 ? 'on' : ''}><i />Theme layer</span>
              <span className={active !== 0 ? 'on' : ''}><i />App layer</span>
              <span className={active === 2 ? 'on' : ''}><i className="beam" />Connected</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
