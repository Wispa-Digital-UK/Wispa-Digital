import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const principlesSection = defineSection({
  label: "Principles",
  description: "Numbered principles.",
  icon: "principles",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    items: f.list(
      "Principles",
      "Principle",
      {
        title: f.text("Title", { max: 70 }),
        text: f.textarea("Description", { max: 220, rows: 3 }),
      },
      { min: 1, max: 8 },
    ),
  },
  defaults: {
    label: "How we work",
    title: "The way we work, *day to day.*",
    items: [
      {
        title: "Clear thinking before decoration",
        text: "We find the real problem behind the brief before anyone opens a design tool, so the work has a reason to exist.",
      },
      { title: "Real work, visible early", text: "You see prototypes, drafts and builds from the first weeks, not a big reveal at the end." },
      {
        title: "Technology in the creative conversation",
        text: "Developers and AI specialists sit in the room from day one, so ideas are designed to be built.",
      },
      {
        title: "Capability that stays with your team",
        text: "Systems, documentation and handover that leave your team stronger, whether or not we stay on.",
      },
    ],
  },
});
