import { CAREERS_MAILTO, CONTACT_EMAIL } from "@/lib/contact";
import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const applySection = defineSection({
  label: "Apply",
  description: "Closing call to send work.",
  icon: "careers",
  numbers: 0,
  tone: "dark",
  fields: {
    title: f.textarea("Heading", { max: 140, rows: 3, help: ACCENT_HELP }),
    buttonLabel: f.text("Button label", { max: 30, optional: true, help: "Leave blank to hide the button." }),
    buttonHref: f.link("Button link", { optional: true }),
    noteBefore: f.text("Note: text before the email", { max: 60, optional: true, help: "Leave the note's three parts blank to hide it." }),
    email: f.text("Note: email shown", { max: 80, optional: true }),
    emailHref: f.link("Note: email link", { optional: true }),
    noteAfter: f.text("Note: text after the email", { max: 160, optional: true }),
  },
  defaults: {
    title: "Show us what you’ve made, *and what you want to make next.*",
    buttonLabel: "Apply online",
    buttonHref: "/careers/apply",
    noteBefore: "Write to",
    email: CONTACT_EMAIL,
    emailHref: CAREERS_MAILTO,
    noteAfter: "with a portfolio, a repo or a few pieces you’re proud of.",
  },
});
