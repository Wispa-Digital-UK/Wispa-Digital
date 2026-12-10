import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const approachSection = defineSection({
  label: "Approach",
  description: "Process steps along a scroll rail.",
  icon: "process",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 3, help: ACCENT_HELP }),
    steps: f.list(
      "Steps",
      "Step",
      {
        title: f.text("Title", { max: 20 }),
        time: f.text("Duration", { max: 20 }),
        text: f.textarea("Text", { max: 220, rows: 3 }),
        items: f.list("Points", "Point", { text: f.text("Point", { max: 40 }) }, { min: 1, max: 5 }),
      },
      { min: 2, max: 9 },
    ),
  },
  defaults: {
    label: "How we work",
    title: "Enough process to create certainty. Enough freedom to create something new.",
    steps: [
      {
        title: "Frame",
        time: "01–02 weeks",
        text: "Find the real problem behind the brief. Align on the customer, commercial outcome, constraints and signals of success.",
        items: [{ text: "Stakeholder alignment" }, { text: "Research synthesis" }, { text: "Opportunity definition" }],
      },
      {
        title: "Explore",
        time: "01–03 weeks",
        text: "Make multiple strategic and creative directions tangible enough to compare, test and improve.",
        items: [{ text: "Concept territories" }, { text: "Rapid prototypes" }, { text: "Customer validation" }],
      },
      {
        title: "Build",
        time: "04–12 weeks",
        text: "Bring brand, experience, content and technology together in one integrated delivery rhythm.",
        items: [{ text: "Design & content" }, { text: "Engineering" }, { text: "Quality assurance" }],
      },
      {
        title: "Evolve",
        time: "Ongoing",
        text: "Launch, observe reality and turn what we learn into the next cycle of advantage.",
        items: [{ text: "Measurement" }, { text: "Optimisation" }, { text: "Capability transfer" }],
      },
    ],
  },
});
