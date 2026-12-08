"use client";

import { useRef } from "react";
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from "@/lib/gsap";
import { careers } from "@/lib/content";
import { Arrow } from "@/components/Icons";
import { ButtonLink } from "@/components/site/Button";
import { SectionHead } from "@/components/site/SectionHead";
import { TextLink } from "@/components/site/TextLink";

const APPLY = "mailto:hello@wispadigital.com?subject=Careers%20at%20Wispa";

/** Careers: the disciplines we hire for. No open roles are claimed. */
export function Disciplines({ n = "03" }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      splitReveal(root.current!.querySelector("h2"));
      batchReveal(root.current!);
    },
    { scope: root },
  );
  return (
    <section className="relative section-y theme-dark bg-canvas text-fg" data-feature ref={root} aria-labelledby="hire-h">
      <div className="wrap">
        <SectionHead n={n} label="Who we look for" titleId="hire-h" title={<>Five disciplines. <em>One standard.</em></>}>
          <p className="type-lead max-w-[30em]" data-reveal>
            There are no open roles listed right now, but we are always glad to see great work in any of these disciplines.
          </p>
        </SectionHead>
        <ul className="border-t border-line-2">
          {careers.disciplines.map((d, i) => (
            <li key={d.name} data-reveal>
              <a
                href={`${APPLY}%20%E2%80%94%20${encodeURIComponent(d.name)}`}
                className="group grid grid-cols-[70px_minmax(0,0.8fr)_minmax(0,1fr)_48px] items-center gap-5 border-b border-line-2 py-[clamp(22px,2.6vw,34px)] transition-[padding] duration-600 ease-out-expo hover:pl-3.5 max-lg:grid-cols-[44px_minmax(0,1fr)_44px]"
              >
                <small className="text-[12.5px] leading-none font-semibold tracking-[0.1em] text-accent">0{i + 1}</small>
                <b className="font-display text-[clamp(30px,3.4vw,56px)] leading-none font-bold tracking-[-0.045em]">{d.name}</b>
                <span className="text-fg-2 max-lg:col-2 max-lg:row-2">{d.roles}</span>
                <i className="grid size-12 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] [transition:background-color_0.4s,color_0.4s,rotate_0.6s_var(--ease-out-expo)] group-hover:rotate-45 group-hover:bg-accent group-hover:text-accent-ink [&_svg]:size-3.5">
                  <Arrow />
                </i>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Careers: how applying works, as a four-step line that draws itself. */
export function Hiring({ n = "04" }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  const steps = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(el.querySelector("h2"));
      batchReveal(el);
      if (reducedMotion()) return;
      gsap.fromTo(
        progress.current,
        { scaleX: 0 },
        { scaleX: 1, ease: "none", scrollTrigger: { trigger: steps.current, start: "top 80%", end: "bottom 55%", scrub: true } },
      );
    },
    { scope: root },
  );
  return (
    <section className="relative section-y" ref={root} aria-labelledby="steps-h">
      <div className="wrap">
        <SectionHead n={n} label="How hiring works" titleId="steps-h" title={<>Four steps, <em>no runaround.</em></>} />
        <div className="relative" ref={steps}>
          <div className="absolute inset-x-0 top-[23px] h-0.5 bg-line max-lg:hidden" aria-hidden="true">
            <i className="block h-full origin-left bg-accent" ref={progress} />
          </div>
          <ol className="relative grid grid-cols-4 gap-7 max-lg:grid-cols-2 max-lg:gap-x-6 max-lg:gap-y-10 max-xs:grid-cols-1">
            {careers.steps.map((s, i) => (
              <li key={s.t} data-reveal>
                <span className="grid size-12 place-items-center rounded-full bg-canvas text-sm leading-none font-bold text-accent shadow-[inset_0_0_0_2px_var(--accent)]">
                  0{i + 1}
                </span>
                <h3 className="mt-6.5 font-display text-[clamp(24px,2vw,32px)] leading-[1.1] font-bold tracking-[-0.03em]">{s.t}</h3>
                <p className="mt-3 text-[15.5px] text-fg-2">{s.d}</p>
              </li>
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
  useGSAP(
    () => {
      splitReveal(root.current!.querySelector("h2"));
      batchReveal(root.current!);
    },
    { scope: root },
  );
  return (
    <section className="relative section-y theme-dark bg-canvas text-fg" data-feature ref={root} aria-labelledby="apply-h">
      <div className="wrap grid grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)] items-end gap-[clamp(32px,5vw,90px)] max-lg:grid-cols-1">
        <h2 className="type-h2 text-[clamp(44px,5.6vw,96px)]" id="apply-h">
          Show us what you’ve made, <em>and what you want to make next.</em>
        </h2>
        <div className="grid justify-items-start gap-5.5" data-reveal>
          <ButtonLink href={APPLY} label="Send your work" />
          <p className="text-fg-2">
            Write to <TextLink href={APPLY} label="hello@wispadigital.com" arrow={false} roll={false} /> with a portfolio, a repo or a few
            pieces you’re proud of.
          </p>
        </div>
      </div>
    </section>
  );
}
