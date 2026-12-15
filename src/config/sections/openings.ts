import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const openingsSection = defineSection({
  label: "Open positions",
  description: "Every open job as a card, filtered by department.",
  icon: "careers",
  numbers: 1,
  tone: "dark",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 240, rows: 3, optional: true }),
    departments: f.list(
      "Department filters",
      "Department",
      { name: f.text("Name", { max: 40 }) },
      { max: 8, help: "Shown as filters even when they have no open roles. Departments of open jobs are added after these." },
    ),
  },
  defaults: {
    label: "Open positions",
    title: "Find your *next role.*",
    lead: "Every role is open to UK-based applicants. Pick one to read the details and apply in a few minutes.",
    departments: [{ name: "Engineering" }, { name: "Design" }, { name: "Marketing" }, { name: "Operations" }],
  },
});
