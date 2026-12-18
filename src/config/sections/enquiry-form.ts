import { CONTACT_EMAIL } from "@/lib/contact";
import { f } from "@/lib/page-fields";
import type { FieldValues } from "@/types/pages";

const options = (label: string, itemLabel: string) => f.list(label, itemLabel, { label: f.text(itemLabel, { max: 40 }) }, { min: 1, max: 12 });

/** The project enquiry form and the panel beside it: the contact page's form, also the home page's quote request. */
export const enquiryFormFields = {
  title: f.text("Form heading", { max: 80 }),
  nameLabel: f.text("Name label", { max: 40 }),
  emailLabel: f.text("Email label", { max: 40 }),
  companyLabel: f.text("Company label", { max: 40 }),
  websiteLabel: f.text("Website label", { max: 40 }),
  websiteHint: f.text("Website hint", { max: 30, optional: true, help: "Shown after the label, e.g. (optional)." }),
  websitePlaceholder: f.text("Website placeholder", { max: 60, optional: true }),
  needsLabel: f.text("Needs question", { max: 60 }),
  needs: options("Needs options", "Option"),
  timingLabel: f.text("Timing question", { max: 60 }),
  timing: options("Timing options", "Option"),
  messageLabel: f.text("Message label", { max: 60 }),
  messagePlaceholder: f.textarea("Message placeholder", { max: 160, rows: 2, optional: true }),
  attachLabel: f.text("Attachments label", { max: 60 }),
  attachHint: f.text("Attachments hint", { max: 120, help: "Which files help, and the limits." }),
  submitLabel: f.text("Send button label", { max: 30 }),
  note: f.textarea("Note beside the button", { max: 160, rows: 2, optional: true }),
  sentNote: f.textarea("Note after sending", { max: 200, rows: 2, help: "Replaces the note once the enquiry has been sent." }),
  contactLabel: f.text("Email heading", { max: 30 }),
  contactEmail: f.text("Email shown", {
    max: 80,
    help: `Shown in the panel beside the form. Enquiries are always addressed to ${CONTACT_EMAIL}.`,
  }),
  baseLabel: f.text("Location heading", { max: 30, optional: true, help: "Leave the heading blank to hide the location." }),
  base: f.text("Location", { max: 60, optional: true }),
  nextTitle: f.text("Next steps heading", { max: 40 }),
  nextSteps: f.list("Next steps", "Step", { text: f.textarea("Step", { max: 160, rows: 2 }) }, { min: 1, max: 6 }),
};

export const enquiryFormDefaults: FieldValues<typeof enquiryFormFields> = {
  title: "Tell us about the project",
  nameLabel: "Your name",
  emailLabel: "Email",
  companyLabel: "Company",
  websiteLabel: "Website",
  websiteHint: "(optional)",
  websitePlaceholder: "yourcompany.com",
  needsLabel: "What do you need?",
  needs: [
    { label: "Shopify theme" },
    { label: "Shopify app" },
    { label: "Website" },
    { label: "Design" },
    { label: "Content" },
    { label: "SEO" },
    { label: "AI" },
    { label: "Not sure yet" },
  ],
  timingLabel: "When would you like to start?",
  timing: [{ label: "As soon as possible" }, { label: "In 1–3 months" }, { label: "In 3+ months" }, { label: "Just exploring" }],
  messageLabel: "Tell us a little more",
  messagePlaceholder: "Where you are now, where you want to get to, and anything we should know.",
  attachLabel: "Attach your requirements",
  attachHint: "A brief, sitemap, spec or screenshots. Up to 3 files, 10 MB each.",
  submitLabel: "Send enquiry",
  note: "We read every enquiry ourselves and reply by email.",
  sentNote: "Thanks, your enquiry is with us. We’ll be in touch by email soon.",
  contactLabel: "New business",
  contactEmail: CONTACT_EMAIL,
  baseLabel: "Base",
  base: "Islamabad, working worldwide",
  nextTitle: "What happens next",
  nextSteps: [
    { text: "We read your note properly and come back with questions, not a template." },
    { text: "A short call to understand the goal, the constraints and the timeline." },
    { text: "A clear proposal: scope, team, programme and cost." },
  ],
};
