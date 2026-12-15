import type { Metadata } from "next";
import Openings from "@/components/careers/Openings";
import MotionKit from "@/components/MotionKit";
import { PageSections } from "@/components/page-builder/PageSections";
import PageHero from "@/components/PageHero";
import Apply from "@/components/pages/Apply";
import Clients from "@/components/pages/Clients";
import Disciplines from "@/components/pages/Disciplines";
import Hiring from "@/components/pages/Hiring";
import Principles from "@/components/pages/Principles";
import Contact from "@/components/sections/Contact";
import Faq from "@/components/sections/Faq";
import Partners from "@/components/sections/Partners";
import Studio from "@/components/sections/Studio";
import Team from "@/components/sections/Team";
import TechStack from "@/components/sections/TechStack";
import Testimonials from "@/components/sections/Testimonials";
import Thesis from "@/components/sections/Thesis";
import { StructuredData } from "@/components/site/StructuredData";
import { pageMetadata, sectionRuns } from "@/lib/page-builder";
import { getPageDocument } from "@/services/page-builder";
import type { AllowedSection, SectionComponents } from "@/types/page-builder";

/** The sections this page can hold (its template's `allowed` list); only these ship with the page. */
const sections: SectionComponents<AllowedSection<"careers">> = {
  pageHero: PageHero,
  openings: Openings,
  disciplines: Disciplines,
  hiring: Hiring,
  apply: Apply,
  partners: Partners,
  thesis: Thesis,
  principles: Principles,
  studio: Studio,
  clients: Clients,
  team: Team,
  testimonials: Testimonials,
  techStack: TechStack,
  faq: Faq,
  contact: Contact,
};

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("careers", (await getPageDocument("careers")).seo);
}

export default async function CareersPage() {
  const document = await getPageDocument("careers");
  return (
    <main id="main">
      <PageSections runs={sectionRuns(document)} components={sections} />
      <MotionKit />
      <StructuredData target="page:careers" />
    </main>
  );
}
