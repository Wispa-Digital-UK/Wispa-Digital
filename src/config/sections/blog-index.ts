import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const blogIndexSection = defineSection({
  label: "Blog index",
  description: "Every published post as a card, newest first and featured, filtered by department.",
  icon: "blog",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 240, rows: 3, optional: true }),
  },
  defaults: {
    label: "Latest articles",
    title: "Notes from *the studio floor.*",
    lead: "Practical thinking on Shopify, design, content, search and applied AI.",
  },
});
