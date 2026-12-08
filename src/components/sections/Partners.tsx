"use client";

import Marquee from "@/components/Marquee";
import { clients } from "@/lib/content";

export default function Partners() {
  return (
    <section className="border-y border-line pt-10 pb-11" aria-label="Clients">
      <p className="wrap mb-5.5 type-label text-muted">Trusted to shape and scale digital experiences for</p>
      <Marquee
        items={clients}
        speed={52}
        render={(s) => {
          const [first, ...rest] = s.split(" ");
          return (
            <span className="font-display text-[clamp(26px,2.6vw,40px)] leading-none font-semibold tracking-[-0.035em] text-muted">
              {first} <b className="font-extrabold text-fg">{rest.join(" ")}</b>
            </span>
          );
        }}
      />
      <ul className="sr-only">
        {clients.map((c) => <li key={c}>{c}</li>)}
      </ul>
    </section>
  );
}
