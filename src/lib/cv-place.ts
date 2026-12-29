import { headingOf } from "@/lib/cv-sections";

/*
 * Where someone lives, from the top of their CV. Only what is clearly a place is taken: anything else is left for HR.
 */

/** Lines at the top of a CV where contact details are. */
export const CONTACT_LINES = 12;

const LABELLED = /^\s*(?:location|city|based in|lives in)\s*[:：-]\s*(.{2,60})/im;
const LABEL = /^(?:location|city|address|based in|lives in)\s*[:：-]?\s+/i;
/** An email, a phone number or a page: the line is about how to reach them. */
const CONTACT = /@|\d[\d\s().-]{7,}\d|\b(?:linkedin|github)\b|https?:/i;
const NAMES = /^\p{Lu}[\p{L}.'’ -]{1,30}(?:, ?\p{Lu}[\p{L}.'’ -]{1,30}){0,2}$/u;
const NOT_PLACES = /\b(?:developer|engineer|designer|manager|analyst|specialist|consultant|intern|trainee|student|graduate|officer|executive|assistant|lead|expert|writer|ltd|limited|inc|llc|pvt|company|agency|university|college|institute|school|remote)\b/i;

const letters = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));
const names = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
const countries = new Set([
  ...letters.flatMap((first) => letters.map((second) => names.of(first + second)?.toLowerCase())).filter((name) => name !== undefined),
  ...["uk", "usa", "us", "uae", "ksa", "england", "scotland", "wales", "northern ireland"],
]);

const isCountry = (name: string) => countries.has(name.toLowerCase().replaceAll(".", ""));
const pieces = (line: string) => line.split(/\s*[|•·;]\s*/);
/** Without a note such as "(Remote)" or an icon in front. */
const tidy = (piece: string) => piece.replace(/\([^)]*\)/g, "").replace(/^[^\p{L}]+|[\s,.]+$/gu, "").trim();

function placeOf(piece: string, contact: boolean): string | null {
  const text = tidy(tidy(piece).replace(LABEL, ""));
  const parts = text.split(/\s*,\s*/);
  const known = isCountry(parts[parts.length - 1]);
  // The street stays out: a town and a country are enough.
  const place = known ? parts.slice(-2).join(", ") : text;
  if (!NAMES.test(place) || NOT_PLACES.test(place)) return null;
  return known || (contact && parts.length > 1) ? place : null;
}

export function placeIn(raw: string): string | null {
  const labelled = LABELLED.exec(raw);
  if (labelled) return tidy(pieces(labelled[1])[0]) || null;
  const lines = raw.split("\n").filter((line) => line.trim());
  for (const [index, line] of lines.slice(0, CONTACT_LINES).entries()) {
    const heading = headingOf(line);
    // Places further down are where they worked or studied.
    if (heading && heading !== "summary" && heading !== "other") return null;
    // The first line is their name, which can be written "Khan, Maya".
    const contact = index > 0 && CONTACT.test(line);
    for (const piece of pieces(line)) {
      const place = placeOf(piece, contact);
      if (place) return place;
    }
  }
  return null;
}
