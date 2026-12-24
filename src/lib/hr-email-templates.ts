import { templatePlaceholders } from "@/config/hr-email-templates";
import type { TemplatePlaceholder, TemplateValues } from "@/types/hiring";

const placeholderPattern = /\{\{\s*([a-z_]+)\s*\}\}/g;

const isPlaceholder = (name: string): name is TemplatePlaceholder => name in templatePlaceholders;

/**
 * Fills a template's {{placeholders}}. A line whose placeholders are all empty is dropped (an in-person invite has no
 * link line), runs of blank lines collapse to one, and unknown names are left as typed so HR notices the mistake.
 * The result is plain text: the email layout escapes it.
 */
export function fillTemplate(text: string, values: TemplateValues): string {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const kept: string[] = [];
  for (const line of lines) {
    const names = [...line.matchAll(placeholderPattern)].map((match) => match[1]!).filter(isPlaceholder);
    const filled = line.replace(placeholderPattern, (whole, name: string) => (isPlaceholder(name) ? (values[name] ?? "").trim() : whole));
    const allEmpty = names.length > 0 && names.every((name) => !values[name]?.trim());
    // Nothing but punctuation left, or a label with nothing after it ("Where:").
    if (allEmpty && (!filled.replace(/[\s:()\-–,.]/g, "") || filled.trim().endsWith(":"))) continue;
    kept.push(filled);
  }
  return kept
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Placeholder names in a template that don't exist, so the editor can warn before saving. */
export function unknownPlaceholders(text: string): string[] {
  return [...new Set([...text.matchAll(placeholderPattern)].map((match) => match[1]!).filter((name) => !isPlaceholder(name)))];
}

/** The first word of a name, for "Hi Sara", with anything odd stripped so a name can't smuggle in text. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0]?.replace(/[^\p{L}'’-]/gu, "").slice(0, 40) || "there";
