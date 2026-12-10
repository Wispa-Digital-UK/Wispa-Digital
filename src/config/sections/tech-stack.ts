import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const techStackSection = defineSection({
  label: "Tech stack",
  description: "Technologies published under Technologies, grouped by category.",
  icon: "deliverables",
  numbers: 1,
  tone: "dark",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 240, rows: 3, optional: true }),
  },
  defaults: {
    label: "Our stack",
    title: "Tools we *build with.*",
    lead: "Proven, well-supported technology, chosen for each project rather than by habit.",
  },
});
