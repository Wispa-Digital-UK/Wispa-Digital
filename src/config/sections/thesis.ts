import { defineSection, f } from "@/lib/page-fields";

export const thesisSection = defineSection({
  label: "Statement",
  description: "A large statement that lights up word by word.",
  icon: "statement",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    statement: f.textarea("Statement", { max: 220, rows: 4 }),
    body: f.textarea("Supporting text", { max: 320, rows: 3 }),
    seal: f.text("Seal text", { max: 60, help: "Runs round the turning seal; it is spaced to fill the circle." }),
  },
  defaults: {
    label: "What makes Wispa different",
    statement: "The digital world doesn’t need another agency producing disconnected deliverables. It needs a team that can see the whole system.",
    body: "What the brand promises, what the product delivers, how technology enables it and where intelligence creates leverage. We work across all four at once.",
    seal: "STRATEGY · DESIGN · TECHNOLOGY · AI · ONE TEAM ·",
  },
});
