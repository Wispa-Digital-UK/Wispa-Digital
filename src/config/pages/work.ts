import { definePageTemplate } from "@/lib/page-builder";
import { COMMON_SECTIONS } from "./common";

export const workTemplate = definePageTemplate({
  title: "Case studies",
  path: "/case-studies",
  description: "One case study told in full, then the clients and a way to get in touch.",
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
        lead: "Fewer projects, shown properly: the thinking, the system and every screen that came out of it.",
        primaryLabel: "Start a project",
        primaryHref: "/contact",
        secondaryLabel: "See the work",
        secondaryHref: "#case-studies",
      },
    },
    { id: "index", type: "caseIndex" },
    { id: "partners", type: "partners" },
    { id: "contact", type: "contact" },
  ],
  seo: {
    metaTitle: "Case studies",
    metaDescription: "Selected Wispa Digital engagements across commerce, brand, websites and applied AI.",
  },
});
