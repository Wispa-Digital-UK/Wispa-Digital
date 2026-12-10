import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const servicesSection = defineSection({
  label: "Capabilities",
  description: "Pinned list of connected capabilities with flowing art.",
  icon: "services",
  numbers: 1,
  tone: "dark",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 100, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 260, rows: 3 }),
    linkLabel: f.text("Link label", { max: 30, optional: true, help: "Leave blank to hide the link." }),
    linkHref: f.link("Link", { optional: true }),
    stageLabel: f.text("Drawing label", { max: 20 }),
    capabilities: f.list(
      "Capabilities",
      "Capability",
      {
        title: f.text("Title", { max: 50 }),
        word: f.text("Keyword", { max: 16, help: "Shown under the number in the drawing." }),
        text: f.textarea("Text", { max: 200, rows: 3 }),
        items: f.list("Services", "Service", { text: f.text("Service", { max: 40 }) }, { min: 1, max: 6 }),
      },
      { fixed: true, help: "Each capability has its own pattern in the drawing, in this order." },
    ),
  },
  defaults: {
    label: "Connected capabilities",
    title: "One partner for the entire digital value chain.",
    lead: "Bring us a sharp problem or a complex transformation. We build the exact team and system needed to move it forward.",
    linkLabel: "Explore our services",
    linkHref: "/services",
    stageLabel: "Discipline",
    capabilities: [
      {
        title: "Strategy & transformation",
        word: "Clarity",
        text: "Define the opportunity, align the business and create a direction people can act on.",
        items: [{ text: "Digital strategy" }, { text: "Research & insight" }, { text: "Service design" }, { text: "Innovation roadmaps" }, { text: "Product strategy" }],
      },
      {
        title: "Brand & creative systems",
        word: "Distinction",
        text: "Build a brand people recognise, remember and choose, then make it work everywhere.",
        items: [{ text: "Positioning" }, { text: "Visual identity" }, { text: "Campaign platforms" }, { text: "Content direction" }, { text: "Design systems" }],
      },
      {
        title: "Web, product & commerce",
        word: "Experience",
        text: "Turn customer intent into clear, useful and high-performing digital journeys.",
        items: [{ text: "UX & UI design" }, { text: "Web experiences" }, { text: "Shopify commerce" }, { text: "Product design" }, { text: "CRO programmes" }],
      },
      {
        title: "Content, campaigns & growth",
        word: "Momentum",
        text: "Create an always-on creative engine that builds relevance and commercial momentum.",
        items: [{ text: "Social content" }, { text: "Motion & video" }, { text: "Performance creative" }, { text: "SEO content" }, { text: "Lifecycle campaigns" }],
      },
      {
        title: "Engineering & platforms",
        word: "Scale",
        text: "Ship fast, maintainable technology that supports the experience and keeps evolving.",
        items: [{ text: "Frontend engineering" }, { text: "Headless platforms" }, { text: "Commerce builds" }, { text: "Design system delivery" }, { text: "Technical optimisation" }],
      },
    ],
  },
});
