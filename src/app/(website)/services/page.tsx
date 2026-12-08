import type { Metadata } from "next";
import MotionKit from "@/components/MotionKit";
import PageHero from "@/components/PageHero";
import Departments from "@/components/pages/Departments";
import Shopify from "@/components/sections/Shopify";
import Approach from "@/components/sections/Approach";
import Faq from "@/components/sections/Faq";
import Contact from "@/components/sections/Contact";
import Light from "@/components/Light";
import { ButtonLink } from "@/components/site/Button";
import { TextLink } from "@/components/site/TextLink";

export const metadata: Metadata = {
  title: "Services",
  description: "Design, development, content, SEO and AI from one senior team, with custom Shopify themes and apps as our speciality.",
};

export default function ServicesPage() {
  return (
    <main id="main">
      <PageHero
        crumb="Services"
        index="00"
        label="Services"
        art="services"
        title={
          <>
            Five departments. <em>One senior team.</em>
          </>
        }
        lead="Design, development, content, SEO and AI under one roof, planned together so every piece of work pulls in the same direction."
      >
        <ButtonLink href="/contact" label="Start a project" />
        <TextLink href="/case-studies" label="See the work" />
      </PageHero>
      <Light>
        <Departments />
      </Light>
      <Shopify n="02" />
      <Light>
        <Approach n="03" />
        <Faq n="04" />
      </Light>
      <Contact n="05" />
      <MotionKit />
    </main>
  );
}
