import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const caseIndexSection = defineSection({
  label: "Case study index",
  description: "Every published case study as a card, filtered by department.",
  icon: "work",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 240, rows: 3, optional: true }),
  },
  defaults: {
    label: "All case studies",
    title: "Every engagement is *a connected system.*",
    lead: "Filter by department to see where each discipline did the work.",
  },
});
