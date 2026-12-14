import type { Metadata } from "next";
import CaseIndex from "@/components/case-studies/CaseIndex";
import MotionKit from "@/components/MotionKit";
import { PageSections } from "@/components/page-builder/PageSections";
import PageHero from "@/components/PageHero";
import CaseChapters from "@/components/pages/CaseChapters";
import Clients from "@/components/pages/Clients";
import Principles from "@/components/pages/Principles";
import Contact from "@/components/sections/Contact";
import Faq from "@/components/sections/Faq";
import Partners from "@/components/sections/Partners";
import Studio from "@/components/sections/Studio";
import Team from "@/components/sections/Team";
import TechStack from "@/components/sections/TechStack";
import Testimonials from "@/components/sections/Testimonials";
import Thesis from "@/components/sections/Thesis";
import Work from "@/components/sections/Work";
import { StructuredData } from "@/components/site/StructuredData";
import { pageMetadata, sectionRuns } from "@/lib/page-builder";
import { getPageDocument } from "@/services/page-builder";
import type { AllowedSection, SectionComponents } from "@/types/page-builder";

/** The sections this page can hold (its template's `allowed` list); only these ship with the page. */
const sections: SectionComponents<AllowedSection<"work">> = {
  pageHero: PageHero,
  caseIndex: CaseIndex,
  caseChapters: CaseChapters,
  work: Work,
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
  return pageMetadata("work", (await getPageDocument("work")).seo);
}

export default async function CaseStudiesPage() {
  const document = await getPageDocument("work");
  return (
    <main id="main">
      <PageSections runs={sectionRuns(document)} components={sections} />
      <MotionKit />
      <StructuredData target="page:work" />
    </main>
  );
}
