'use client';

import { useRef, useState } from 'react';
import { useGSAP, splitReveal, batchReveal } from '@/lib/gsap';
import { faqs } from '@/lib/content';

export default function Faq({ n = '10' }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(0);

  useGSAP(() => { splitReveal(root.current!.querySelector('.h2')); batchReveal(root.current); }, { scope: root });

  return (
    <section className="sec faq" ref={root} aria-labelledby="faq-h">
      <div className="wrap faq__grid">
        <div className="faq__intro">
          <p className="index" data-reveal><b>{n}</b><span className="index__t">Common questions</span></p>
          <h2 className="h2" id="faq-h">Before we start building.</h2>
          <p className="lead" data-reveal>Clear answers to the things ambitious teams usually want to know first.</p>
        </div>
        <ol className="faq__list">
          {faqs.map((f, i) => (
            <li key={f.q} className={`faq__item${open === i ? ' is-open' : ''}`} data-reveal>
              <button type="button" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
                <span className="faq__n">0{i + 1}</span>
                <span className="faq__q">{f.q}</span>
                <span className="faq__x" aria-hidden="true" />
              </button>
              <div className="faq__a" id={`faq-${i}`} role="region"><div><p>{f.a}</p></div></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
