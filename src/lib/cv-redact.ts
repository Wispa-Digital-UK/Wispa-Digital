import type { CvOwner } from "@/types/screening";

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Lines that say something about the person which a job must not be decided on, wherever their label starts one. */
const PERSONAL_LINE =
  /^[\s•·*|–-]*(?:date of birth|d\.?\s?o\.?\s?b\.?|birth ?date|born|place of birth|age|gender|sex|nationality|citizenship|ethnicity|race|religion|marital status|father(?:['’]?s)?(?: name)?|mother(?:['’]?s)?(?: name)?|husband(?:['’]?s)?(?: name)?|cnic|nic|national id(?:entity)?(?: card)?(?: (?:no|number))?|passport(?: (?:no|number))?|(?:home |postal |permanent |current )?address|photo(?:graph)?|disability|pronouns)\b\.?\s*(?:[:：=|\t]|[-–—]\s).*$/gim;

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const LINK = /\b(?:https?:\/\/|www\.)[^\s<>()]+|\b(?:linkedin|github|behance|dribbble|gitlab|facebook|instagram|twitter|x)\.(?:com|net)\/[^\s<>()]+/gi;
const PHONE = /(?<![\p{L}\p{N}])(?:\+|\(|\d)[\d\s().\-/]{7,}\d(?![\p{L}\p{N}])/gu;

/** "2018 - 2021" and "01/2018 – 03/2021" are dates in a job, not a phone number. */
const looksLikeDates = (text: string) => /^\(?(?:\d{1,2}[/.\-\s])?(?:\d{1,2}[/.\-\s])?(?:19|20)\d{2}(?:\s*[-/.\s]\s*(?:\d{1,2}[/.\-\s])?(?:\d{1,2}[/.\-\s])?(?:19|20)\d{2})?\)?$/.test(text.trim());

/** A link's site without the page, which often carries a name. */
const site = (link: string) => `[link: ${link.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0]}]`;

/** Lines at the top of a CV where a name on its own is the person's. */
const HEADING_LINES = 8;

/**
 * Takes out what the comparison doesn't need and must not see: the person's name, contact details, links, and lines
 * labelled with personal details such as date of birth or nationality. It can't catch every way of writing them.
 */
export function redact(text: string, owner: CvOwner): string {
  const parts = owner.name.trim().split(/\s+/).filter(Boolean);
  let out = text.replace(PERSONAL_LINE, "[personal detail removed]").replace(EMAIL, "[email]").replace(LINK, site);
  out = out.replace(PHONE, (match) => {
    const digits = match.replace(/\D/g, "").length;
    return digits < 9 || digits > 15 || looksLikeDates(match) ? match : "[phone]";
  });
  if (parts.length > 1) out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${parts.map(escape).join("[\\s.,]+")}(?![\\p{L}\\p{N}])`, "giu"), "[name]");
  const names = parts.filter((part) => part.length > 2);
  if (names.length === 0) return out;
  const single = new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.map(escape).join("|")})(?![\\p{L}\\p{N}])`, "giu");
  let seen = 0;
  return out
    .split("\n")
    .map((line) => {
      if (!line.trim() || seen >= HEADING_LINES) return line;
      seen += 1;
      return line.replace(single, "[name]");
    })
    .join("\n");
}
