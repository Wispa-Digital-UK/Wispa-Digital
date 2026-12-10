import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const pageHeroSection = defineSection({
  label: "Page hero",
  description: "Breadcrumb, headline, intro, buttons and the page's generative art.",
  icon: "hero",
  numbers: 0,
  tone: "dark",
  fields: {
    crumb: f.text("Breadcrumb", { max: 40 }),
    label: f.text("Label", { max: 40 }),
    title: f.textarea("Headline", { max: 120, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 320, rows: 4 }),
    art: f.select("Art", [
      { value: "about", label: "Signal" },
      { value: "services", label: "Departments" },
      { value: "work", label: "Work" },
      { value: "careers", label: "Careers" },
      { value: "contact", label: "Contact" },
    ]),
    primaryLabel: f.text("Main button label", { max: 30, optional: true, help: "Leave blank to hide the button." }),
    primaryHref: f.link("Main button link", { optional: true }),
    secondaryLabel: f.text("Second link label", { max: 30, optional: true, help: "Leave blank to hide the link." }),
    secondaryHref: f.link("Second link", { optional: true }),
  },
  defaults: {
    crumb: "Page",
    label: "Page",
    title: "A clear headline, *with an accent.*",
    lead: "One or two sentences that set up the page.",
    art: "about",
    primaryLabel: "Start a project",
    primaryHref: "/contact",
    secondaryLabel: "",
    secondaryHref: "",
  },
});
