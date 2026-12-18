"use client";

import { useRef } from "react";
import { requestQuoteAction } from "@/app/(website)/contact/actions";
import EnquiryForm from "@/components/pages/enquiry/EnquiryForm";
import { Accent } from "@/components/site/Accent";
import { SectionHead } from "@/components/site/SectionHead";
import { useMotion } from "@/hooks/useMotion";
import type { SectionProps } from "@/types/page-builder";

/** Request a quote: the contact page's enquiry form with a budget question and files attached. It lands in the inbox ready to become a proposal. */
export default function Quote({ n, content }: SectionProps<"quote">) {
  const root = useRef<HTMLElement>(null);

  useMotion(
    ({ splitReveal, batchReveal }) => {
      const el = root.current!;
      splitReveal(el.querySelector("h2"));
      batchReveal(el);
    },
    { scope: root },
  );

  return (
    <section className="relative section-y" id="quote" ref={root} aria-labelledby="quote-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="quote-h" title={<Accent text={content.heading} />}>
          <p className="max-w-[30em] type-lead" data-reveal>
            {content.lead}
          </p>
        </SectionHead>
        <EnquiryForm content={content} titleId="quote-form-h" send={requestQuoteAction} budget={{ label: content.budgetLabel, options: content.budgets }} />
      </div>
    </section>
  );
}
