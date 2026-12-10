import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const deptStripSection = defineSection({
  label: "Departments strip",
  description: "The five departments in a row.",
  icon: "departments",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    items: f.list(
      "Departments",
      "Department",
      {
        name: f.text("Name", { max: 30 }),
        line: f.textarea("Summary", { max: 90, rows: 2 }),
        href: f.link("Link", { help: "Usually the department on the services page, e.g. /services#design." }),
      },
      // Five cards fill the five-column row.
      { fixed: true },
    ),
  },
  defaults: {
    label: "What we do",
    title: "Five departments, *one plan.*",
    items: [
      { name: "Design", line: "Social, product, video and AI-assisted creative.", href: "/services#design" },
      { name: "Development", line: "Custom builds and Shopify commerce.", href: "/services#development" },
      { name: "Content", line: "Copy, campaigns and always-on content.", href: "/services#content" },
      { name: "SEO", line: "Technical, content and local search.", href: "/services#seo" },
      { name: "AI", line: "Agents, automation and creative AI.", href: "/services#ai" },
    ],
  },
});
