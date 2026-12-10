import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const testimonialsSection = defineSection({
  label: "Testimonials",
  description: "Quotes published under Testimonials.",
  icon: "statement",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
  },
  defaults: {
    label: "Client words",
    title: "What clients *say.*",
  },
});
