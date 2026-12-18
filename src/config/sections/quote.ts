import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";
import { enquiryFormDefaults, enquiryFormFields } from "./enquiry-form";

export const quoteSection = defineSection({
  label: "Quote request",
  description: "The enquiry form as a quote request, with a budget question and attachments.",
  icon: "quote",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    heading: f.textarea("Heading", { max: 100, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 260, rows: 3 }),
    budgetLabel: f.text("Budget question", { max: 60 }),
    budgets: f.list("Budget options", "Option", { label: f.text("Option", { max: 40 }) }, { min: 1, max: 8 }),
    ...enquiryFormFields,
  },
  defaults: {
    label: "Request a quote",
    heading: "Tell us what you’re building. *We’ll scope it to you.*",
    lead: "Tell us about the project and attach anything that helps. We’ll come back with a proposal written for your business, not a price list.",
    budgetLabel: "Rough budget",
    budgets: [{ label: "Under £5k" }, { label: "£5k–£10k" }, { label: "£10k–£25k" }, { label: "£25k+" }, { label: "Not sure yet" }],
    ...enquiryFormDefaults,
    title: "Request a quote",
    submitLabel: "Request a quote",
    note: "No obligation. Prices exclude VAT and are scoped after a short discovery call.",
    sentNote: "Thanks, your request is with us. We’ll reply by email within one working day.",
    nextSteps: [
      { text: "We read your brief and any files, and come back with questions." },
      { text: "A short discovery call to agree the goal, scope and timeline." },
      { text: "Your tailored proposal: scope, team, programme and cost." },
    ],
  },
});
