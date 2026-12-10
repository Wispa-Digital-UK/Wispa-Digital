import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const teamSection = defineSection({
  label: "Team",
  description: "The people published under Team, with photos and roles.",
  icon: "team",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 240, rows: 3, optional: true }),
  },
  defaults: {
    label: "The team",
    title: "Senior people, *one team.*",
    lead: "The people who will work on your project, from the first call to launch and beyond.",
  },
});
