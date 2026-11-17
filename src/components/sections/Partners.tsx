'use client';

import Marquee from '../Marquee';
import { clients } from '@/lib/content';

export default function Partners() {
  return (
    <section className="partners" aria-label="Clients">
      <p className="wrap partners__label">Trusted to shape and scale digital experiences for</p>
      <Marquee
        className="partners__marquee"
        items={clients}
        speed={52}
        render={(s) => {
          const [first, ...rest] = s.split(' ');
          return <span className="partners__name">{first} <b>{rest.join(' ')}</b></span>;
        }}
      />
      <ul className="vh">{clients.map((c) => <li key={c}>{c}</li>)}</ul>
    </section>
  );
}
