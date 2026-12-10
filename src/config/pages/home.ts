import { definePageTemplate } from "@/lib/page-builder";
import { COMMON_SECTIONS } from "./common";

export const homeTemplate = definePageTemplate({
  title: "Home",
  path: "/",
  description: "The hero, the Shopify practice, capabilities, AI, work, pricing and the closing call to action.",
  allowed: ["hero", "shopify", "services", "ai", "work", "deliverables", "approach", "pricing", ...COMMON_SECTIONS],
  sections: [
    { id: "hero", type: "hero" },
    { id: "partners", type: "partners" },
    { id: "shopify", type: "shopify" },
    { id: "thesis", type: "thesis" },
    { id: "services", type: "services" },
    { id: "ai", type: "ai" },
    { id: "work", type: "work" },
    { id: "deliverables", type: "deliverables" },
    { id: "approach", type: "approach" },
    { id: "studio", type: "studio" },
    { id: "pricing", type: "pricing" },
    { id: "faq", type: "faq" },
    { id: "contact", type: "contact" },
  ],
  seo: {
    metaTitle: "Wispa Digital — Strategy, design, technology and AI",
    metaDescription: "Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team.",
  },
});
