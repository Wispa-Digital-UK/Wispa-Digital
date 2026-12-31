import type { AccentWord } from "@/types/site";

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Up to two initials, e.g. "Ada Lovelace" → "AL". */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** snake_case identifier as a label, e.g. "case_study" → "Case study". */
export function humanize(value: string): string {
  return capitalize(value.replace(/_/g, " "));
}

/** Words of a heading in order, flagged when they sit inside *asterisks* (the accent). */
export function accentWords(text: string): AccentWord[] {
  return text
    .split(/\*([^*]+)\*/)
    .flatMap((part, i) => part.split(/\s+/).filter(Boolean).map((word) => ({ word, accent: i % 2 === 1 })));
}

/** "1 section", "3 sections": a count with its noun. Pass the plural when it isn't just an added s. */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The same name, whatever the case and the spaces between its words. */
export const sameName = (a: string, b: string) => {
  const plain = (name: string) => name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  return plain(a) === plain(b);
};

const htmlEntities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Text made safe to place inside HTML. */
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => htmlEntities[c]);
