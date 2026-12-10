import { CAREERS_MAILTO } from "@/lib/contact";
import { definePageTemplate } from "@/lib/page-builder";
import { COMMON_SECTIONS } from "./common";

export const careersTemplate = definePageTemplate({
  title: "Careers",
  path: "/careers",
  description: "How the team works, the disciplines, hiring and how to apply.",
  allowed: ["pageHero", "disciplines", "hiring", "apply", ...COMMON_SECTIONS],
  sections: [
    {
      id: "hero",
      type: "pageHero",
      settings: {
        crumb: "Careers",
        label: "Careers",
        art: "careers",
        title: "Build what’s next, *with us.*",
        lead: "We’re a senior, multidisciplinary team across design, development, content, SEO and AI. If you care about craft and like working close to the people you build for, we’d like to meet you.",
        primaryLabel: "Send your work",
        primaryHref: CAREERS_MAILTO,
        secondaryLabel: "",
        secondaryHref: "",
      },
    },
    { id: "principles", type: "principles", settings: { label: "How we work", title: "The way we work, *day to day.*" } },
    { id: "disciplines", type: "disciplines" },
    { id: "hiring", type: "hiring" },
    { id: "apply", type: "apply" },
  ],
  seo: {
    metaTitle: "Careers",
    metaDescription: "Join a senior, multidisciplinary team across design, development, content, SEO and AI.",
  },
});
