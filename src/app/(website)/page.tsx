import type { Metadata } from "next";
import Loader from "@/components/Loader";
import MotionKit from "@/components/MotionKit";
import { PageSections } from "@/components/page-builder/PageSections";
import Clients from "@/components/pages/Clients";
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
const sections: SectionComponents<AllowedSection<"home">> = {
  hero: Hero,
  shopify: Shopify,
  services: Services,
  ai: AI,
  work: Work,
  deliverables: Deliverables,
  approach: Approach,
  pricing: Pricing,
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
  return pageMetadata("home", (await getPageDocument("home")).seo);
}

export default async function Home() {
  const document = await getPageDocument("home");
  return (
    <>
      <Loader />
      <main id="main">
        <PageSections runs={sectionRuns(document)} components={sections} />
        <MotionKit />
        <StructuredData target="page:home" />
      </main>
    </>
  );
}
