import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const studioSection = defineSection({
  label: "Studio",
  description: "The studio, with the globe and its locations.",
  icon: "studio",
  numbers: 1,
  tone: "dark",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 100, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 300, rows: 4 }),
    points: f.list("Principles", "Principle", { text: f.text("Principle", { max: 60 }) }, { min: 1, max: 6 }),
    places: f.list(
      "Globe places",
      "Place",
      { name: f.text("Name", { max: 24 }) },
      { fixed: true, help: "The studio, then where the clients are. The signal on the globe travels between them." },
    ),
    placeTag: f.text("Place card", { max: 24 }),
    placeTagNote: f.text("Place card highlight", { max: 24 }),
    statValue: f.text("Stat card number", { max: 4 }),
    statLabel: f.text("Stat card label", { max: 24 }),
    statNote: f.text("Stat card second line", { max: 24, optional: true }),
  },
  defaults: {
    label: "The studio",
    title: "Senior minds. Close collaboration. *No relay race.*",
    lead: "The people in the room are the people doing the work. We assemble a focused senior team around the challenge and keep strategy connected to every decision through launch.",
    points: [
      { text: "Clear thinking before decoration" },
      { text: "Real work, visible early" },
      { text: "Technology in the creative conversation" },
      { text: "Capability that stays with your team" },
    ],
    places: [{ name: "Islamabad" }, { name: "United Kingdom" }],
    placeTag: "Islamabad",
    placeTagNote: "Worldwide",
    statValue: "05",
    statLabel: "Disciplines",
    statNote: "one team",
  },
});
