import { defineSection } from "@/lib/page-fields";
import { enquiryFormDefaults, enquiryFormFields } from "./enquiry-form";

export const contactFormSection = defineSection({
  label: "Contact form",
  description: "The enquiry form and what happens next.",
  icon: "form",
  numbers: 1,
  tone: "light",
  fields: enquiryFormFields,
  defaults: enquiryFormDefaults,
});
