import PageHero from "@/components/PageHero";
import Apply from "@/components/pages/Apply";
import CaseChapters from "@/components/pages/CaseChapters";
import Clients from "@/components/pages/Clients";
import ContactForm from "@/components/pages/ContactForm";
import Departments from "@/components/pages/Departments";
import DeptStrip from "@/components/pages/DeptStrip";
import Disciplines from "@/components/pages/Disciplines";
import Hiring from "@/components/pages/Hiring";
import Principles from "@/components/pages/Principles";
import AI from "@/components/sections/AI";
import Approach from "@/components/sections/Approach";
import Contact from "@/components/sections/Contact";
import Deliverables from "@/components/sections/Deliverables";
import Faq from "@/components/sections/Faq";
import Hero from "@/components/sections/Hero";
import Partners from "@/components/sections/Partners";
import Pricing from "@/components/sections/Pricing";
import Services from "@/components/sections/Services";
import Shopify from "@/components/sections/Shopify";
import Studio from "@/components/sections/Studio";
import Thesis from "@/components/sections/Thesis";
import Work from "@/components/sections/Work";
import type { SectionComponents } from "@/types/page-builder";
import { BlogIndexPreview } from "./BlogIndexPreview";
import { CaseIndexPreview } from "./CaseIndexPreview";
import { OpeningsPreview } from "./OpeningsPreview";
import { TeamPreview } from "./TeamPreview";
import { TechStackPreview } from "./TechStackPreview";
import { TestimonialsPreview } from "./TestimonialsPreview";

/**
 * Every section, for the editor's preview only, which can show any page. Public pages import just
 * their own sections, so this map never reaches a visitor.
 */
export const allSections: SectionComponents = {
  hero: Hero,
  pageHero: PageHero,
  partners: Partners,
  shopify: Shopify,
  thesis: Thesis,
  services: Services,
  ai: AI,
  work: Work,
  deliverables: Deliverables,
  approach: Approach,
  studio: Studio,
  pricing: Pricing,
  faq: Faq,
  contact: Contact,
  principles: Principles,
  deptStrip: DeptStrip,
  clients: Clients,
  team: TeamPreview,
  testimonials: TestimonialsPreview,
  techStack: TechStackPreview,
  departments: Departments,
  disciplines: Disciplines,
  hiring: Hiring,
  openings: OpeningsPreview,
  apply: Apply,
  caseChapters: CaseChapters,
  caseIndex: CaseIndexPreview,
  blogIndex: BlogIndexPreview,
  contactForm: ContactForm,
};
