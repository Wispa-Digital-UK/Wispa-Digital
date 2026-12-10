import { definePageTemplate } from "@/lib/page-builder";
import { COMMON_SECTIONS } from "./common";

export const servicesTemplate = definePageTemplate({
  title: "Services",
  path: "/services",
  description: "The five departments, the Shopify practice, the process and common questions.",
  allowed: ["pageHero", "departments", "shopify", "approach", "services", ...COMMON_SECTIONS],
  sections: [
    {
      id: "hero",
      type: "pageHero",
      settings: {
        crumb: "Services",
        label: "Services",
        art: "services",
        title: "Five departments. *One senior team.*",
        lead: "Design, development, content, SEO and AI under one roof, planned together so every piece of work pulls in the same direction.",
        primaryLabel: "Start a project",
        primaryHref: "/contact",
        secondaryLabel: "See the work",
        secondaryHref: "/case-studies",
      },
    },
    { id: "departments", type: "departments" },
    { id: "shopify", type: "shopify" },
    { id: "approach", type: "approach" },
    { id: "faq", type: "faq" },
    { id: "contact", type: "contact" },
  ],
  seo: {
    metaTitle: "Services",
    metaDescription: "Design, development, content, SEO and AI from one senior team, with custom Shopify themes and apps as our speciality.",
  },
});
