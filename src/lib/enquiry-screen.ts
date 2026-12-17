import { OUTREACH_THRESHOLD, outreachRules } from "@/config/enquiry-screen";
import type { EnquiryScreen, NewEnquiry } from "@/types/services";

const LINK = /https?:\/\/|www\./gi;

/** Scores a public enquiry for signs of a sales pitch (freelancers, agencies, SEO outreach) rather than a client. */
export function screenEnquiry(enquiry: Pick<NewEnquiry, "name" | "company" | "message">): EnquiryScreen {
  const text = [enquiry.name, enquiry.company ?? "", enquiry.message].join("\n");
  const found = outreachRules.filter((rule) => rule.pattern.test(text));
  const links = text.match(LINK)?.length ?? 0;
  const score = found.reduce((total, rule) => total + rule.weight, 0) + (links >= 2 ? 1 : 0);
  const signs = found.filter((rule) => rule.weight > 0).map((rule) => rule.label);
  if (links >= 2) signs.push(`Has ${links} links`);
  return { outreach: score >= OUTREACH_THRESHOLD, signs };
}
