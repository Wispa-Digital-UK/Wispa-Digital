import type { Metadata } from "next";
import MotionKit from "@/components/MotionKit";
import PageHero from "@/components/PageHero";
import Thesis from "@/components/sections/Thesis";
import Principles from "@/components/pages/Principles";
import { DeptStrip, Clients } from "@/components/pages/AboutBits";
import Studio from "@/components/sections/Studio";
import Contact from "@/components/sections/Contact";
import Light from "@/components/Light";
import { ButtonLink } from "@/components/site/Button";
import { TextLink } from "@/components/site/TextLink";

export const metadata: Metadata = {
  title: "About us",
  description: "Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team.",
};

export default function AboutPage() {
  return (
    <main id="main">
      <PageHero
        crumb="About us"
        index="00"
        label="About Wispa"
        art="about"
        title={
          <>
            One senior team. <em>One signal.</em>
          </>
        }
        lead="Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team, working from Islamabad with clients in the UK and beyond."
      >
        <ButtonLink href="/contact" label="Work with us" />
        <TextLink href="/careers" label="Join the team" />
      </PageHero>
      <Light>
        <Thesis n="01" />
      </Light>
      <Principles
        n="02"
        title={
          <>
            Four principles <em>behind every project.</em>
          </>
        }
      />
      <Light>
        <DeptStrip n="03" />
      </Light>
      <Studio n="04" />
      <Light>
        <Clients n="05" />
      </Light>
      <Contact n="06" />
      <MotionKit />
    </main>
  );
}
