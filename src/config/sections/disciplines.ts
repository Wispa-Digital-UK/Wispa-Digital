import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const disciplinesSection = defineSection({
  label: "Disciplines",
  description: "The disciplines the team covers.",
  icon: "team",
  numbers: 1,
  tone: "dark",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    intro: f.textarea("Intro", { max: 320, rows: 3, optional: true }),
    items: f.list(
      "Disciplines",
      "Discipline",
      {
        name: f.text("Name", { max: 30 }),
        roles: f.text("Roles", { max: 80 }),
        href: f.link("Link", { optional: true, help: "Leave blank to open an email to the careers inbox about this discipline." }),
      },
      { min: 1, max: 10 },
    ),
  },
  defaults: {
    label: "Who we look for",
    title: "Five disciplines. *One standard.*",
    intro: "There are no open roles listed right now, but we are always glad to see great work in any of these disciplines.",
    items: [
      { name: "Design", roles: "Social, product and motion designers", href: "" },
      { name: "Development", roles: "Shopify and front-end developers", href: "" },
      { name: "Content", roles: "Writers and content strategists", href: "" },
      { name: "SEO", roles: "Technical and content SEO specialists", href: "" },
      { name: "AI", roles: "AI engineers and creative technologists", href: "" },
    ],
  },
});
