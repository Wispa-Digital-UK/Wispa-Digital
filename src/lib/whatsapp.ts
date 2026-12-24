import { DEFAULT_WHATSAPP_COUNTRY, whatsappCountries, whatsappMessages } from "@/config/hiring";
import { fillTemplate, firstName } from "@/lib/hr-email-templates";
import type { TemplateValues, WhatsAppMessageKey } from "@/types/hiring";

/** The calling code for a number typed without one: the job's country when its location names one. */
export function whatsappCountryFor(location: string | null | undefined): string {
  if (!location) return DEFAULT_WHATSAPP_COUNTRY;
  return whatsappCountries.find((country) => country.pattern.test(location))?.code ?? DEFAULT_WHATSAPP_COUNTRY;
}

/**
 * A phone number the way WhatsApp links want it: calling code and number, digits only ("923001234567").
 * "+92 300…" and "0092 300…" keep their code, a local "0300…" or "300…" takes `country`, and eleven digits or more
 * without a leading 0 are taken to carry their code already. Null when what's left can't be a phone number.
 */
export function whatsappNumber(phone: string | null | undefined, country: string): string | null {
  // "+44 (0)7700…" is how UK numbers are often written; the (0) is dialled only from inside the country.
  const typed = (phone ?? "").replace(/\(0\)/g, "").trim();
  const digits = typed.replace(/\D/g, "");
  if (digits.length < 7) return null;
  let number: string;
  if (typed.startsWith("+")) number = digits;
  else if (digits.startsWith("00")) number = digits.slice(2);
  else if (digits.startsWith("0")) number = country + digits.slice(1);
  else if (digits.length >= 11) number = digits;
  else number = country + digits;
  return /^[1-9]\d{7,14}$/.test(number) ? number : null;
}

/** Opens a chat with `number` in WhatsApp (the app, or WhatsApp Web), with `text` typed in and not yet sent. */
export const whatsappHref = (number: string, text: string) => `https://wa.me/${number}${text.trim() ? `?text=${encodeURIComponent(text.trim())}` : ""}`;

/** The placeholders every opening message can use. */
export const whatsappValues = (candidate: { name: string; jobTitle: string }, company: string, sender: string): TemplateValues => ({
  first_name: firstName(candidate.name),
  candidate_name: candidate.name,
  job_title: candidate.jobTitle,
  company,
  sender_name: sender,
});

/** An opening message, filled in. `respond` adds the candidate's link for confirming an interview. */
export function whatsappMessage(key: WhatsAppMessageKey, values: TemplateValues, respond?: string | null): string {
  const text = fillTemplate(whatsappMessages[key], values);
  return respond ? `${text}\n\nPlease confirm, or ask for another time, here: ${respond}` : text;
}
