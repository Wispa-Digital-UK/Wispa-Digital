import { definePageTemplate } from "@/lib/page-builder";
import { COMMON_SECTIONS } from "./common";

export const workTemplate = definePageTemplate({
  title: "Case studies",
  path: "/case-studies",
  description: "Every case study, filtered by department.",
  allowed: ["pageHero", "caseIndex", "caseChapters", "work", ...COMMON_SECTIONS],
  sections: [
    {
      id: "hero",
      type: "pageHero",
      settings: {
        crumb: "Case studies",
        label: "Selected work",
        art: "work",
        title: "Work that *shows the work.*",
        lead: "Selected engagements across commerce, brand, websites and applied AI. Each one is a connected system, not a one-off deliverable.",
        primaryLabel: "Start a project",
        primaryHref: "/contact",
        secondaryLabel: "",
        secondaryHref: "",
      },
    },
    { id: "partners", type: "partners" },
    { id: "index", type: "caseIndex" },
    { id: "contact", type: "contact" },
  ],
  seo: {
    metaTitle: "Case studies",
    metaDescription: "Selected Wispa Digital engagements across commerce, brand, websites and applied AI.",
  },
});
