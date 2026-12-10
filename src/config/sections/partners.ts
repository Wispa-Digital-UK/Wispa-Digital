import { defineSection, f } from "@/lib/page-fields";

export const partnersSection = defineSection({
  label: "Client logos",
  description: "Scrolling strip of client names.",
  icon: "logos",
  numbers: 0,
  tone: "dark",
  fields: {
    label: f.text("Label", { max: 80 }),
    clients: f.list("Clients", "Client", { name: f.text("Name", { max: 40, help: "Words after the first are shown in bold." }) }, { min: 1, max: 12 }),
  },
  defaults: {
    label: "Trusted to shape and scale digital experiences for",
    clients: [{ name: "Furniture Instore" }, { name: "Sofa Direct" }, { name: "Interior Shop Fitter" }, { name: "Coventry MOT Centre" }],
  },
});
