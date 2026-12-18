"use client";

import { useRef } from "react";
import { sendEnquiryAction } from "@/app/(website)/contact/actions";
import { useMotion } from "@/hooks/useMotion";
import type { SectionProps } from "@/types/page-builder";
import EnquiryForm from "./enquiry/EnquiryForm";

/** Project enquiry. Sending saves it to the admin inbox (Enquiries), where it shows as new on the dashboard. */
export default function ContactForm({ content }: SectionProps<"contactForm">) {
  const root = useRef<HTMLElement>(null);
  useMotion(({ batchReveal }) => batchReveal(root.current!), { scope: root });

  return (
    <section className="relative section-y" ref={root} aria-labelledby="cform-h">
      <div className="wrap">
        <EnquiryForm content={content} titleId="cform-h" send={sendEnquiryAction} />
      </div>
    </section>
  );
}
