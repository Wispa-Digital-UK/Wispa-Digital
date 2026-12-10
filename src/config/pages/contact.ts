import { definePageTemplate } from "@/lib/page-builder";
import { COMMON_SECTIONS } from "./common";

export const contactTemplate = definePageTemplate({
  title: "Contact",
  path: "/contact",
  description: "The enquiry form and common questions.",
  allowed: ["pageHero", "contactForm", ...COMMON_SECTIONS],
  sections: [
    {
      id: "hero",
      type: "pageHero",
      settings: {
        crumb: "Contact",
        label: "Contact us",
        art: "contact",
        title: "Start a *project.*",
        lead: "Tell us what you’re working on. The more context you share, the more useful our first reply will be.",
        primaryLabel: "",
        primaryHref: "",
        secondaryLabel: "",
        secondaryHref: "",
      },
    },
    { id: "form", type: "contactForm" },
    { id: "faq", type: "faq" },
  ],
  seo: {
    metaTitle: "Contact us",
    metaDescription: "Start a project with Wispa Digital: Shopify, websites, design, content, SEO and AI.",
  },
});
