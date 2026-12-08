'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { useGSAP, splitReveal, batchReveal } from '@/lib/gsap';
import { departmentsDetail } from '@/lib/content';
import { Arrow } from '../Icons';

/** About: the five departments as a compact row of links into the services page. */
export function DeptStrip({ n = '04' }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => { splitReveal(root.current!.querySelector('.h2')); batchReveal(root.current!); }, { scope: root });
  return (
    <section className="sec dstrip" ref={root} aria-labelledby="dstrip-h">
      <div className="wrap">
        <div className="head">
          <p className="index" data-reveal><b>{n}</b><span className="index__t">What we do</span></p>
          <h2 className="h2" id="dstrip-h">Five departments, <em>one plan.</em></h2>
        </div>
        <div className="dstrip__row">
          {departmentsDetail.map((d) => (
            <Link key={d.key} href={`/services#${d.key}`} className="dstrip__item" data-reveal>
              <small>{d.n}</small>
              <b>{d.name}</b>
              <span>{d.line}</span>
              <i><Arrow /></i>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* What each client relationship covers, from the case studies; Coventry MOT Centre has no case study yet. */
const CLIENTS = [
  ['Furniture Instore', 'Commerce, campaigns and AI imagery', '/case-studies#furniture-instore'],
  ['Sofa Direct', 'Brand and digital experience', '/case-studies#sofa-direct'],
  ['Interior Shop Fitters', 'Website and social design', '/case-studies#interior-shop-fitters'],
  ['Coventry MOT Centre', 'Client', null],
] as const;

/** About: the clients, as large type with what we do for each. */
export function Clients({ n = '06' }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => { splitReveal(root.current!.querySelector('.h2')); batchReveal(root.current!); }, { scope: root });
  return (
    <section className="sec clients" ref={root} aria-labelledby="clients-h">
      <div className="wrap">
        <div className="head">
          <p className="index" data-reveal><b>{n}</b><span className="index__t">Who we work with</span></p>
          <h2 className="h2" id="clients-h">Brands we build <em>alongside.</em></h2>
        </div>
        <ul className="clients__list">
          {CLIENTS.map(([name, what, href]) => (
            <li key={name} data-reveal>
              {href ? <Link href={href}><b>{name}</b><span>{what}</span><i><Arrow /></i></Link> : <div><b>{name}</b><span>{what}</span></div>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
