import type { Metadata } from "next";
import BlogIndex from "@/components/blog/BlogIndex";
import MotionKit from "@/components/MotionKit";
import { PageSections } from "@/components/page-builder/PageSections";
import PageHero from "@/components/PageHero";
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
import { StructuredData } from "@/components/site/StructuredData";
import { pageMetadata, sectionRuns } from "@/lib/page-builder";
import { getPageDocument } from "@/services/page-builder";
import type { AllowedSection, SectionComponents } from "@/types/page-builder";

/** The sections this page can hold (its template's `allowed` list); only these ship with the page. */
const sections: SectionComponents<AllowedSection<"blog">> = {
  pageHero: PageHero,
  blogIndex: BlogIndex,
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
  return pageMetadata("blog", (await getPageDocument("blog")).seo);
}

/** The blog hub, built from sections in the page editor. The post list is cached until a post is saved, and refreshed every five minutes for scheduled posts. */
export default async function BlogPage() {
  const document = await getPageDocument("blog");
  return (
    <main id="main">
      <PageSections runs={sectionRuns(document)} components={sections} />
      <MotionKit />
      <StructuredData target="page:blog" />
    </main>
  );
}
