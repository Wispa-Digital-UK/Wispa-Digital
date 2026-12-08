import type { Metadata } from "next";
import MotionKit from "@/components/MotionKit";
import PageHero from "@/components/PageHero";
import Partners from "@/components/sections/Partners";
import CaseChapters from "@/components/pages/CaseChapters";
import Contact from "@/components/sections/Contact";
import { ButtonLink } from "@/components/site/Button";

export const metadata: Metadata = {
  title: "Case studies",
  description: "Selected Wispa Digital engagements across commerce, brand, websites and applied AI.",
};

export default function CaseStudiesPage() {
  return (
    <main id="main">
      <PageHero
        crumb="Case studies"
        index="00"
        label="Selected work"
        art="work"
        title={
          <>
            Work that <em>shows the work.</em>
          </>
        }
        lead="Selected engagements across commerce, brand, websites and applied AI. Each one is a connected system, not a one-off deliverable."
      >
        <ButtonLink href="/contact" label="Start a project" />
      </PageHero>
      <Partners />
      <CaseChapters />
      <Contact n="05" />
      <MotionKit />
    </main>
  );
}
