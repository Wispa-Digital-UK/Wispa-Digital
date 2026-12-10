"use client";

import { Accent } from "@/components/site/Accent";
import { ButtonLink } from "@/components/site/ButtonLink";
import { TextLink } from "@/components/site/TextLink";
import { useSectionReveal } from "@/hooks/useSectionReveal";
import type { SectionProps } from "@/types/page-builder";

/** Careers: closing call to send work. */
export default function Apply({ content }: SectionProps<"apply">) {
  const { title, buttonLabel, buttonHref, noteBefore, email, emailHref, noteAfter } = content;
  const root = useSectionReveal();
  return (
    <section className="relative section-y theme-dark bg-canvas text-fg" data-feature ref={root} aria-labelledby="apply-h">
      <div className="wrap grid grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)] items-end gap-[clamp(32px,5vw,90px)] max-lg:grid-cols-1">
        <h2 className="type-h2 text-[clamp(44px,5.6vw,96px)]" id="apply-h">
          <Accent text={title} />
        </h2>
        <div className="grid justify-items-start gap-5.5" data-reveal>
          {buttonLabel && buttonHref ? <ButtonLink href={buttonHref} label={buttonLabel} /> : null}
          {noteBefore || email || noteAfter ? (
            <p className="text-fg-2">
              {noteBefore}{" "}
              {email && emailHref ? <TextLink href={emailHref} label={email} arrow={false} roll={false} /> : email} {noteAfter}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
