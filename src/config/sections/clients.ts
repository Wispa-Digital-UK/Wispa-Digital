import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const clientsSection = defineSection({
  label: "Clients",
  description: "Clients and what was delivered for them.",
  icon: "logos",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    items: f.list(
      "Clients",
      "Client",
      {
        name: f.text("Name", { max: 40 }),
        work: f.text("What we did", { max: 60 }),
        href: f.link("Link", { optional: true, help: "Usually the client's case study, e.g. /case-studies#sofa-direct. Leave blank for no link." }),
      },
      { min: 1, max: 12 },
    ),
  },
  defaults: {
    label: "Who we work with",
    title: "Brands we build *alongside.*",
    items: [
      { name: "Furniture Instore", work: "Commerce, campaigns and AI imagery", href: "/case-studies#furniture-instore" },
      { name: "Sofa Direct", work: "Brand and digital experience", href: "/case-studies#sofa-direct" },
      { name: "Interior Shop Fitters", work: "Website and social design", href: "/case-studies#interior-shop-fitters" },
      { name: "Coventry MOT Centre", work: "Client", href: "" },
    ],
  },
});
