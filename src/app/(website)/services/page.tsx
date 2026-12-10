import type { Metadata } from "next";
import MotionKit from "@/components/MotionKit";
import { PageSections } from "@/components/page-builder/PageSections";
import PageHero from "@/components/PageHero";
import Clients from "@/components/pages/Clients";
import Departments from "@/components/pages/Departments";
import Principles from "@/components/pages/Principles";
import Approach from "@/components/sections/Approach";
import Contact from "@/components/sections/Contact";
import Faq from "@/components/sections/Faq";
import Partners from "@/components/sections/Partners";
import Services from "@/components/sections/Services";
import Shopify from "@/components/sections/Shopify";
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
const sections: SectionComponents<AllowedSection<"services">> = {
  pageHero: PageHero,
  departments: Departments,
  shopify: Shopify,
  approach: Approach,
  services: Services,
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
  return pageMetadata("services", (await getPageDocument("services")).seo);
}

export default async function ServicesPage() {
  const document = await getPageDocument("services");
  return (
    <main id="main">
      <PageSections runs={sectionRuns(document)} components={sections} />
      <MotionKit />
      <StructuredData target="page:services" />
    </main>
  );
}
