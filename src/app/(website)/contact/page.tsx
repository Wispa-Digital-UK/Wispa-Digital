import type { Metadata } from "next";
import MotionKit from "@/components/MotionKit";
import PageHero from "@/components/PageHero";
import ContactForm from "@/components/pages/ContactForm";
import Faq from "@/components/sections/Faq";
import Light from "@/components/Light";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Start a project with Wispa Digital: Shopify, websites, design, content, SEO and AI.",
};

export default function ContactPage() {
  return (
    <main id="main">
      <PageHero
        crumb="Contact"
        index="00"
        label="Contact us"
        art="contact"
        title={
          <>
            Start a <em>project.</em>
          </>
        }
        lead="Tell us what you’re working on. The more context you share, the more useful our first reply will be."
      />
      <Light>
        <ContactForm />
        <Faq n="02" />
      </Light>
      <MotionKit />
    </main>
  );
}
