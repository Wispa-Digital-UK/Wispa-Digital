import type { Metadata } from "next";
import MotionKit from "@/components/MotionKit";
import PageHero from "@/components/PageHero";
import Principles from "@/components/pages/Principles";
import { Disciplines, Hiring, Apply } from "@/components/pages/CareersBits";
import Light from "@/components/Light";
import { ButtonLink } from "@/components/site/Button";

export const metadata: Metadata = {
  title: "Careers",
  description: "Join a senior, multidisciplinary team across design, development, content, SEO and AI.",
};

export default function CareersPage() {
  return (
    <main id="main">
      <PageHero
        crumb="Careers"
        index="00"
        label="Careers"
        art="careers"
        title={
          <>
            Build what’s next, <em>with us.</em>
          </>
        }
        lead="We’re a senior, multidisciplinary team across design, development, content, SEO and AI. If you care about craft and like working close to the people you build for, we’d like to meet you."
      >
        <ButtonLink href="mailto:hello@wispadigital.com?subject=Careers%20at%20Wispa" label="Send your work" />
      </PageHero>
      <Light>
        <Principles
          n="01"
          label="How we work"
          title={
            <>
              The way we work, <em>day to day.</em>
            </>
          }
        />
      </Light>
      <Disciplines n="02" />
      <Light>
        <Hiring n="03" />
      </Light>
      <Apply />
      <MotionKit />
    </main>
  );
}
