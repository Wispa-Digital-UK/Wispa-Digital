import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";
import { CONTACT_EMAIL } from "@/lib/contact";

export const contactSection = defineSection({
  label: "Call to action",
  description: "Closing call to action with contact details.",
  icon: "contact",
  numbers: 1,
  tone: "dark",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 90, rows: 2, help: ACCENT_HELP }),
    buttonLabel: f.text("Button label", { max: 30, optional: true, help: "Leave blank to hide the button." }),
    buttonHref: f.link("Button link", { optional: true }),
    emailLabel: f.text("Email label", { max: 30 }),
    email: f.text("Email", { max: 80, optional: true, help: "Leave blank to hide it." }),
    baseLabel: f.text("Location label", { max: 30 }),
    base: f.text("Location", { max: 60, optional: true, help: "Leave blank to hide it." }),
    marquee: f.list("Scrolling words", "Word", { text: f.text("Word", { max: 24 }) }, { min: 1, max: 12 }),
  },
  defaults: {
    label: "Have a serious ambition?",
    title: "Let’s build the thing your competitors *won’t see coming.*",
    buttonLabel: "Start a conversation",
    buttonHref: "/contact",
    emailLabel: "New business",
    email: CONTACT_EMAIL,
    baseLabel: "Base",
    base: "Islamabad, working worldwide",
    marquee: [
      { text: "Strategy" },
      { text: "Brand" },
      { text: "Commerce" },
      { text: "Content" },
      { text: "Engineering" },
      { text: "Applied AI" },
    ],
  },
});
