import { defineSection, f } from "@/lib/page-fields";

const facts = (label: string, itemLabel: string) => f.list(label, itemLabel, { label: f.text(itemLabel, { max: 40 }) }, { max: 8 });

export const caseChaptersSection = defineSection({
  label: "Case studies",
  description: "Case studies as chapters, each with its film.",
  icon: "work",
  // One number per chapter, so the next section carries on after the last one.
  numbers: (content) => content.chapters.length,
  tone: "dark",
  fields: {
    scopeTerm: f.text("Scope heading", { max: 20 }),
    departmentsTerm: f.text("Departments heading", { max: 20 }),
    linkLabel: f.text("Link label", { max: 40, optional: true, help: "Shown under every chapter. Leave blank to hide it." }),
    linkHref: f.link("Link", { optional: true }),
    chapters: f.list(
      "Chapters",
      "Chapter",
      {
        anchor: f.text("Anchor", { max: 60, help: "Lowercase, no spaces. Links such as /case-studies#sofa-direct jump to this chapter." }),
        client: f.text("Client", { max: 40 }),
        kind: f.text("Engagement", { max: 40 }),
        art: f.select("Visual", [
          { value: "fis", label: "Catalogue system (Furniture Instore)" },
          { value: "sd", label: "Modular sofas (Sofa Direct)" },
          { value: "isf", label: "Before and after film (Interior Shop Fitters)" },
          { value: "engine", label: "Production pipeline (AI Production Studio)" },
        ]),
        title: f.textarea("Title", { max: 120, rows: 2 }),
        text: f.textarea("Story", { max: 400, rows: 4 }),
        scope: facts("Scope", "Scope item"),
        departments: facts("Departments", "Department"),
      },
      { min: 1, max: 10 },
    ),
  },
  defaults: {
    scopeTerm: "Scope",
    departmentsTerm: "Departments",
    linkLabel: "Discuss a similar project",
    linkHref: "/contact",
    chapters: [
      {
        anchor: "furniture-instore",
        client: "Furniture Instore",
        kind: "Ongoing partnership",
        art: "fis",
        title: "Turning a large product catalogue into a connected commerce and content system.",
        text: "Wispa works across ecommerce experience, product storytelling, campaign systems and AI-enabled asset production, keeping a complex retail brand clear, consistent and commercially useful.",
        scope: [{ label: "Commerce UX & CRO" }, { label: "Campaign creative" }, { label: "AI product imagery" }, { label: "Content operations" }],
        departments: [{ label: "Design" }, { label: "Development" }, { label: "Content" }, { label: "AI" }],
      },
      {
        anchor: "sofa-direct",
        client: "Sofa Direct",
        kind: "Brand & digital experience",
        art: "sd",
        title: "Rebuilding a value-led sofa brand around confidence, clarity and conversion.",
        text: "A connected redesign spanning the visual system, homepage, collection journeys, product detail experience, modular-sofa configuration and developer-ready foundations.",
        scope: [{ label: "Brand evolution" }, { label: "UX & conversion" }, { label: "Modular PDP" }, { label: "Design system" }],
        departments: [{ label: "Design" }, { label: "Development" }],
      },
      {
        anchor: "interior-shop-fitters",
        client: "Interior Shop Fitters",
        kind: "Website & social design",
        art: "isf",
        title: "A commercial fit-out brand, designed like a fit-out drawing.",
        text: "A complete website and social system in a “site-spec brutalism” language: ink rules on a hard grid, hi-vis orange and spec-sheet labels. A long-form homepage, fifteen inner pages, three hero directions and Instagram templates in four directions.",
        scope: [{ label: "Design system" }, { label: "Homepage + 15 inner pages" }, { label: "Before / after compare" }, { label: "Social templates" }],
        departments: [{ label: "Design" }, { label: "Content" }],
      },
      {
        anchor: "ai-production-studio",
        client: "Wispa AI Production Studio",
        kind: "Internal capability",
        art: "engine",
        title: "Turning product information into a repeatable, on-brand creative engine.",
        text: "Wispa’s AI production workflows connect product data, brand rules, creative direction, image and video generation, review and delivery, without sacrificing fidelity.",
        scope: [{ label: "Creative AI direction" }, { label: "Prompt systems" }, { label: "Workflow automation" }, { label: "Quality governance" }],
        departments: [{ label: "AI" }, { label: "Design" }],
      },
    ],
  },
});
