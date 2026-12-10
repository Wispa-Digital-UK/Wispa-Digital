import { definePageTemplate } from "@/lib/page-builder";
import { COMMON_SECTIONS } from "./common";

export const aboutTemplate = definePageTemplate({
  title: "About",
  path: "/about",
  description: "Who Wispa is: the statement, principles, departments, studio and clients.",
  allowed: ["pageHero", "deptStrip", ...COMMON_SECTIONS],
  sections: [
    {
      id: "hero",
      type: "pageHero",
      settings: {
        crumb: "About us",
        label: "About Wispa",
        art: "about",
        title: "One senior team. *One signal.*",
        lead: "Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team, working from Islamabad with clients in the UK and beyond.",
        primaryLabel: "Work with us",
        primaryHref: "/contact",
        secondaryLabel: "Join the team",
        secondaryHref: "/careers",
      },
    },
    { id: "thesis", type: "thesis" },
    { id: "principles", type: "principles", tone: "dark", settings: { title: "Four principles *behind every project.*" } },
    { id: "dept-strip", type: "deptStrip" },
    { id: "studio", type: "studio" },
    { id: "clients", type: "clients" },
    { id: "contact", type: "contact" },
  ],
  seo: {
    metaTitle: "About us",
    metaDescription: "Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team.",
  },
});
