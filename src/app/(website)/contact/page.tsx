import type { Metadata } from "next";
import MotionKit from "@/components/MotionKit";
import { PageSections } from "@/components/page-builder/PageSections";
import PageHero from "@/components/PageHero";
import Clients from "@/components/pages/Clients";
import ContactForm from "@/components/pages/ContactForm";
import Principles from "@/components/pages/Principles";
import Contact from "@/components/sections/Contact";
import Faq from "@/components/sections/Faq";
import Partners from "@/components/sections/Partners";
import Studio from "@/components/sections/Studio";
import Thesis from "@/components/sections/Thesis";
import { pageMetadata, sectionRuns } from "@/lib/page-builder";
import { getPageDocument } from "@/services/page-builder";
import type { AllowedSection, SectionComponents } from "@/types/page-builder";

/** The sections this page can hold (its template's `allowed` list); only these ship with the page. */
const sections: SectionComponents<AllowedSection<"contact">> = {
  pageHero: PageHero,
  contactForm: ContactForm,
  partners: Partners,
  thesis: Thesis,
  principles: Principles,
  studio: Studio,
  clients: Clients,
  faq: Faq,
  contact: Contact,
};

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("contact", (await getPageDocument("contact")).seo);
}

export default async function ContactPage() {
  const document = await getPageDocument("contact");
  return (
    <main id="main">
      <PageSections runs={sectionRuns(document)} components={sections} />
      <MotionKit />
    </main>
  );
}
