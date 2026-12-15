import { CAREERS_MAILTO } from "@/lib/contact";
import { definePageTemplate } from "@/lib/page-builder";
import { COMMON_SECTIONS } from "./common";

export const careersTemplate = definePageTemplate({
  title: "Careers",
  path: "/careers",
  description: "The Career Hub: the open positions, how hiring works and how to apply.",
  allowed: ["pageHero", "openings", "disciplines", "hiring", "apply", ...COMMON_SECTIONS],
  sections: [
    {
      id: "hero",
      type: "pageHero",
      settings: {
        crumb: "Careers",
        label: "Careers",
        art: "careers",
        title: "Join *our team.*",
        lead: "Build the future of digital with a UK-based agency that values craft, growth, and people.",
        primaryLabel: "View open positions",
        primaryHref: "#open-positions",
        secondaryLabel: "How hiring works",
        secondaryHref: "#hiring",
      },
    },
    { id: "openings", type: "openings" },
    { id: "hiring", type: "hiring" },
    {
      id: "apply",
      type: "apply",
      settings: {
        title: "Don’t see a role that fits? *Send us your CV anyway.*",
        buttonLabel: "Email your CV",
        buttonHref: CAREERS_MAILTO,
        noteBefore: "Prefer a form?",
        email: "Send a general application",
        emailHref: "/careers/apply",
        noteAfter: "and we’ll keep you in mind for future roles.",
      },
    },
  ],
  seo: {
    metaTitle: "Careers",
    metaDescription: "Join a UK-based digital agency that values craft, growth and people. See the open positions and apply online.",
  },
});
