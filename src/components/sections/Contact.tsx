"use client";

import { useRef } from "react";
import Marquee from "@/components/Marquee";
import { Accent } from "@/components/site/Accent";
import { ButtonLink } from "@/components/site/ButtonLink";
import { Eyebrow } from "@/components/site/Eyebrow";
import { TextLink } from "@/components/site/TextLink";
import { useMotion } from "@/hooks/useMotion";
import { reducedMotion } from "@/lib/device";
import type { SectionProps } from "@/types/page-builder";

const RINGS = [
  "size-[40vw] bg-[radial-gradient(circle,rgb(25_195_204/0.18),transparent_62%)]",
  "size-[62vw] border border-[rgb(92_227_223/0.14)] animate-breathe",
  "size-[88vw] border border-[rgb(92_227_223/0.14)] animate-breathe [animation-delay:1.2s]",
];

export default function Contact({ n, content }: SectionProps<"contact">) {
  const { buttonLabel, buttonHref, email, base } = content;
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useMotion(
    ({ gsap, SplitText, batchReveal }) => {
      const el = root.current!;
      batchReveal(el);
      if (reducedMotion()) return;
      const h = title.current!;
      const split = SplitText.create(h, { type: "lines,chars", mask: "lines", linesClass: "split-line" });
      gsap.from(split.chars, { yPercent: 120, rotate: 6, stagger: 0.012, duration: 1.2, scrollTrigger: { trigger: h, start: "top 82%", once: true, toggleActions: "play play none none" } });

      /* Rings that answer the pointer */
      const gx = gsap.quickTo(glow.current, "x", { duration: 1.6, ease: "power3" });
      const gy = gsap.quickTo(glow.current, "y", { duration: 1.6, ease: "power3" });
      const sec = (e: PointerEvent) => { const r = el.getBoundingClientRect(); gx(e.clientX - r.left - r.width / 2); gy(e.clientY - r.top - r.height / 2); };
      el.addEventListener("pointermove", sec);
      return () => { split.revert(); el.removeEventListener("pointermove", sec); };
    },
    { scope: root },
  );

  return (
    <section className="relative isolate overflow-hidden theme-dark bg-canvas text-fg" data-feature id="contact" ref={root} aria-labelledby="contact-h">
      <div className="pointer-events-none absolute top-1/2 left-1/2 -z-1 size-0" aria-hidden="true" ref={glow}>
        {RINGS.map((ring) => (
          <i key={ring} className={`absolute top-1/2 left-1/2 -translate-1/2 rounded-full ${ring}`} />
        ))}
      </div>
      <div className="wrap relative section-y pb-[clamp(64px,7vw,100px)]">
        <Eyebrow n={n} data-reveal>
          {content.label}
        </Eyebrow>
        <h2 className="mt-9 mb-[clamp(48px,6vw,84px)] max-w-[13em] type-display text-[clamp(48px,7.6vw,132px)] leading-[1.06] tracking-[-0.055em]" id="contact-h" ref={title}>
          <Accent text={content.title} />
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-8 border-t border-line-2 pt-9">
          {buttonLabel && buttonHref ? <ButtonLink href={buttonHref} label={buttonLabel} size="lg" /> : null}
          <dl className="flex gap-[clamp(32px,5vw,88px)] max-sm:flex-col max-sm:gap-6" data-reveal>
            {email ? (
              <div>
                <dt className="mb-2.5 type-label text-muted">{content.emailLabel}</dt>
                <dd className="text-[17px]">
                  <TextLink href={`mailto:${email}`} label={email} arrow={false} />
                </dd>
              </div>
            ) : null}
            {base ? (
              <div>
                <dt className="mb-2.5 type-label text-muted">{content.baseLabel}</dt>
                <dd className="text-[17px]">{base}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </div>
      <Marquee
        className="border-t border-line bg-canvas py-5.5 font-display text-[clamp(48px,7vw,120px)] leading-none font-extrabold tracking-[-0.05em] text-canvas [-webkit-text-stroke:2.4px_rgb(156_220_226/0.4)] [paint-order:stroke_fill] [&_svg]:size-[34px]"
        items={content.marquee.map((m) => m.text)}
        speed={70}
      />
    </section>
  );
}
