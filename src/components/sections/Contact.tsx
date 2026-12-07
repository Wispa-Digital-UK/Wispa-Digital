'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { gsap, SplitText, useGSAP, batchReveal, reducedMotion } from '@/lib/gsap';
import { Arrow } from '../Icons';
import Marquee from '../Marquee';
import Roll from '../Roll';

export default function Contact({ n = '11' }: { n?: string }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      batchReveal(el);
      if (reducedMotion()) return;
      const h = el.querySelector('.contact__title')!;
      const split = SplitText.create(h, { type: 'lines,chars', mask: 'lines', linesClass: 'split-line' });
      gsap.from(split.chars, { yPercent: 120, rotate: 6, stagger: 0.012, duration: 1.2, scrollTrigger: { trigger: h, start: 'top 82%', once: true, toggleActions: 'play play none none' } });

      /* Rings that answer the pointer */
      const glow = el.querySelector<HTMLElement>('.contact__glow')!;
      const gx = gsap.quickTo(glow, 'x', { duration: 1.6, ease: 'power3' });
      const gy = gsap.quickTo(glow, 'y', { duration: 1.6, ease: 'power3' });
      const sec = (e: PointerEvent) => { const r = el.getBoundingClientRect(); gx(e.clientX - r.left - r.width / 2); gy(e.clientY - r.top - r.height / 2); };
      el.addEventListener('pointermove', sec);
      return () => { split.revert(); el.removeEventListener('pointermove', sec); };
    },
    { scope: root },
  );

  return (
    <section className="feature contact" id="contact" ref={root} aria-labelledby="contact-h">
      <div className="contact__glow" aria-hidden="true"><i /><i /><i /></div>
      <div className="wrap sec contact__in">
        <p className="index" data-reveal><b>{n}</b><span className="index__t">Have a serious ambition?</span></p>
        <h2 className="contact__title display" id="contact-h">Let’s build the thing your competitors <em>won’t see coming.</em></h2>
        <div className="contact__row">
          <Link className="btn contact__cta" href="/contact" data-magnetic><Roll text="Start a conversation" /><span className="arrow"><Arrow /></span></Link>
          <dl className="contact__meta" data-reveal>
            <div><dt>New business</dt><dd><a className="link" href="mailto:hello@wispadigital.com"><Roll text="hello@wispadigital.com" /></a></dd></div>
            <div><dt>Base</dt><dd>Islamabad, working worldwide</dd></div>
          </dl>
        </div>
      </div>
      <Marquee className="contact__marquee" items={['Strategy', 'Brand', 'Commerce', 'Content', 'Engineering', 'Applied AI']} speed={70} />
    </section>
  );
}
