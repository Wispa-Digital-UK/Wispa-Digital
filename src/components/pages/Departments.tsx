"use client";

import { useRef, useState } from "react";
import { Accent } from "@/components/site/Accent";
import { SectionHead } from "@/components/site/SectionHead";
import { TextLink } from "@/components/site/TextLink";
import { useMotion } from "@/hooks/useMotion";
import { reducedMotion } from "@/lib/device";
import type { SectionProps } from "@/types/page-builder";

/** Services page: the departments. A sticky index on the left follows the department in view. */
export default function Departments({ n, content }: SectionProps<"departments">) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useMotion(
    ({ gsap, ScrollTrigger, splitReveal, batchReveal }) => {
      const el = root.current!;
      splitReveal(el.querySelector("h2"));
      batchReveal(el);
      const blocks = el.querySelectorAll<HTMLElement>("[data-department]");
      blocks.forEach((b, i) =>
        ScrollTrigger.create({ trigger: b, start: "top 55%", end: "bottom 55%", onToggle: (st) => st.isActive && setActive(i) }),
      );
      if (reducedMotion()) return;
      blocks.forEach((b) => {
        gsap.fromTo(
          b.querySelector("[data-department-number]"),
          { yPercent: 40, opacity: 0 },
          { yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: b, start: "top 90%", end: "top 45%", scrub: true } },
        );
        gsap.from(b.querySelectorAll("li"), {
          y: 24,
          autoAlpha: 0,
          stagger: 0.05,
          duration: 0.9,
          scrollTrigger: { trigger: b, start: "top 70%", once: true, toggleActions: "play play none none" },
        });
      });
    },
    { scope: root },
  );

  return (
    <section className="relative section-y" id="departments" ref={root} aria-labelledby="dept-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="dept-h" title={<Accent text={content.title} />}>
          {content.intro ? (
            <p className="type-lead max-w-[30em]" data-reveal>
              {content.intro}
            </p>
          ) : null}
        </SectionHead>
        <div className="grid grid-cols-[minmax(200px,0.34fr)_minmax(0,1fr)] items-start gap-[clamp(32px,6vw,110px)] max-lg:grid-cols-1">
          <nav className="sticky top-[130px] grid border-t border-line-2 max-lg:hidden" aria-label="Departments">
            {content.items.map((d, i) => (
              <a
                key={i}
                href={`#${d.anchor}`}
                className="group relative flex items-baseline gap-3.5 border-b border-line-2 py-4 font-display text-[22px] leading-[1.1] font-bold tracking-[-0.02em] text-muted [transition:color_0.4s,padding_0.6s_var(--ease-out-expo)] hover:text-fg data-active:pl-2.5 data-active:text-fg"
                data-active={i === active || undefined}
              >
                <small className="font-sans text-xs leading-none font-semibold tracking-[0.1em] text-muted group-data-active:text-accent">
                  {String(i + 1).padStart(2, "0")}
                </small>
                {d.name}
                <i className="absolute -bottom-px left-0 h-0.5 w-full origin-left scale-x-0 bg-accent transition-transform duration-700 ease-out-expo group-data-active:scale-x-100" />
              </a>
            ))}
          </nav>
          <div>
            {content.items.map((d, i) => (
              <article
                key={i}
                id={d.anchor}
                className="relative scroll-mt-[110px] border-t border-line-2 pt-[clamp(40px,5vw,70px)] pb-[clamp(50px,6vw,90px)]"
                data-department
              >
                <span
                  className="pointer-events-none absolute top-[clamp(20px,3vw,40px)] right-0 font-display text-[clamp(110px,14vw,230px)] leading-[0.8] font-extrabold tracking-[-0.06em] type-outline"
                  data-department-number
                  aria-hidden="true"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="relative text-[12.5px] leading-none font-semibold tracking-[0.2em] text-accent uppercase">{d.line}</p>
                <h3 className="relative mt-4.5 font-display text-[clamp(48px,5.4vw,92px)] leading-[0.95] font-bold tracking-[-0.05em]">
                  {d.name}
                </h3>
                <p className="relative mt-6 max-w-[32em] text-[clamp(17px,1.25vw,20px)] leading-[1.55] text-fg-2">{d.text}</p>
                {d.services.length ? (
                  <ul className="relative my-8.5 grid max-w-[760px] grid-cols-2 gap-x-7.5 border-t border-line max-lg:grid-cols-1">
                    {d.services.map((x, j) => (
                      <li
                        key={j}
                        className="flex items-baseline gap-3 border-b border-line py-3.5 text-[15.5px] text-fg-2 before:size-1.5 before:flex-none before:rounded-[2px] before:bg-accent before:transform-[rotate(45deg)_translateY(-2px)]"
                      >
                        {x.label}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {d.linkLabel && d.linkHref ? <TextLink href={d.linkHref} label={d.linkLabel} /> : null}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
