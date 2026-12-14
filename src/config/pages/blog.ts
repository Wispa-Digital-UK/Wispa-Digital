import { definePageTemplate } from "@/lib/page-builder";
import { COMMON_SECTIONS } from "./common";

export const blogTemplate = definePageTemplate({
  title: "Blog",
  path: "/blog",
  description: "Every published post, filtered by department.",
  allowed: ["pageHero", "blogIndex", ...COMMON_SECTIONS],
  sections: [
    {
      id: "hero",
      type: "pageHero",
      settings: {
        crumb: "Blog",
        label: "Blog",
        art: "work",
        title: "Ideas worth *putting to work.*",
        lead: "Practical notes from our departments on Shopify, design, content, search and applied AI: what we’d tell you if you asked us over coffee.",
        primaryLabel: "Start a project",
        primaryHref: "/contact",
        secondaryLabel: "",
        secondaryHref: "",
      },
    },
    { id: "index", type: "blogIndex" },
    { id: "contact", type: "contact" },
  ],
  seo: {
    metaTitle: "Blog",
    metaDescription: "Practical thinking from Wispa Digital on Shopify, design, content, SEO and applied AI.",
  },
});
