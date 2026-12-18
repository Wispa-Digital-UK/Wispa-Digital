import { aiSection } from "./ai";
import { applySection } from "./apply";
import { approachSection } from "./approach";
import { blogIndexSection } from "./blog-index";
import { caseChaptersSection } from "./case-chapters";
import { caseIndexSection } from "./case-index";
import { clientsSection } from "./clients";
import { contactSection } from "./contact";
import { contactFormSection } from "./contact-form";
import { deliverablesSection } from "./deliverables";
import { departmentsSection } from "./departments";
import { deptStripSection } from "./dept-strip";
import { disciplinesSection } from "./disciplines";
import { faqSection } from "./faq";
import { heroSection } from "./hero";
import { hiringSection } from "./hiring";
import { openingsSection } from "./openings";
import { pageHeroSection } from "./page-hero";
import { partnersSection } from "./partners";
import { quoteSection } from "./quote";
import { principlesSection } from "./principles";
import { servicesSection } from "./services";
import { shopifySection } from "./shopify";
import { studioSection } from "./studio";
import { teamSection } from "./team";
import { techStackSection } from "./tech-stack";
import { testimonialsSection } from "./testimonials";
import { thesisSection } from "./thesis";
import { workSection } from "./work";

/** Every section type a page can be built from. Definitions only: no React, safe on the server and in the editor. */
export const sectionDefinitions = {
  hero: heroSection,
  pageHero: pageHeroSection,
  partners: partnersSection,
  shopify: shopifySection,
  thesis: thesisSection,
  services: servicesSection,
  ai: aiSection,
  work: workSection,
  deliverables: deliverablesSection,
  approach: approachSection,
  studio: studioSection,
  quote: quoteSection,
  faq: faqSection,
  contact: contactSection,
  principles: principlesSection,
  deptStrip: deptStripSection,
  clients: clientsSection,
  team: teamSection,
  testimonials: testimonialsSection,
  techStack: techStackSection,
  departments: departmentsSection,
  disciplines: disciplinesSection,
  hiring: hiringSection,
  openings: openingsSection,
  apply: applySection,
  caseChapters: caseChaptersSection,
  caseIndex: caseIndexSection,
  blogIndex: blogIndexSection,
  contactForm: contactFormSection,
} as const;

/** Section types that were renamed. A saved page keeps the section in its place under the new type, with fresh defaults. */
export const renamedSections: Record<string, keyof typeof sectionDefinitions> = {
  pricing: "quote",
};
