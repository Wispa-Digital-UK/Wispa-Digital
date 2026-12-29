import type { CvSection, CvSectionKind } from "@/types/scoring";

const HEADINGS: readonly [CvSectionKind, RegExp][] = [
  ["projects", /^(?:(?:key|personal|academic|selected|notable|relevant|major|final[- ]year|university|technical|side|ai|ml|my|recent|research) )*projects?(?: (?:work|experience|portfolio|undertaken))?$/],
  ["experience", /^(?:(?:work|working|professional|employment|career|job|relevant|industry|internship|industrial|practical) )*(?:experiences?|history|employment|internships?)(?: (?:and|&) (?:internships?|training|achievements))?$/],
  ["skills", /^(?:(?:key|technical|core|professional|soft|computer|it|programming|my|relevant|other) )*(?:skills?|competenc(?:y|ies)|technologies|tools|tech stack|expertise)(?: (?:and|&|set|summary) ?[a-z ]{0,24})?$/],
  ["education", /^(?:(?:academic|educational) )?(?:education|qualifications?|background|academics?)(?: (?:and|&) [a-z ]{0,24}| history| background)?$/],
  ["summary", /^(?:(?:professional|career|personal|executive) )?(?:summary|profile|objective|statement|about(?: me)?|introduction)$/],
  ["other", /^(?:(?:professional|online|key|extra[- ]?curricular|personal) )*(?:certificat(?:es?|ions?)|courses?|trainings?|awards?|achievements?|honou?rs?|publications?|languages?|interests?|hobbies|references?|activities|volunteer(?:ing)?(?: (?:work|experience))?|contact(?: (?:details|information))?|links?)(?: (?:and|&) [a-z ]{0,24})?$/],
];

/** Longest a heading can be; a longer line is text. */
const HEADING_LENGTH = 45;

export function headingOf(line: string): CvSectionKind | null {
  const title = line
    .toLowerCase()
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "")
    .replace(/\s+/g, " ");
  if (!title || title.length > HEADING_LENGTH) return null;
  return HEADINGS.find(([, pattern]) => pattern.test(title))?.[0] ?? null;
}

/**
 * A CV cut at its own headings, each on a line of its own or in front of a colon ("Skills: Python, SQL"). What comes
 * before the first is its summary.
 */
export function sectionsOf(text: string): CvSection[] {
  const sections: CvSection[] = [{ kind: "summary", text: "" }];
  for (const line of text.split("\n")) {
    const colon = line.indexOf(":");
    const whole = headingOf(line);
    // "Final-year project: a chatbot" is about one project; it doesn't start a new part.
    const lead = whole === null && colon > 0 && !/project\s*$/i.test(line.slice(0, colon)) ? headingOf(line.slice(0, colon)) : null;
    if (whole) sections.push({ kind: whole, text: "" });
    else if (lead) sections.push({ kind: lead, text: `${line.slice(colon + 1).trim()}\n` });
    else sections[sections.length - 1].text += `${line}\n`;
  }
  return sections.filter((section) => section.text.trim());
}

/** All of a CV's text under one kind of heading. */
export const textOf = (sections: CvSection[], kind: CvSectionKind): string =>
  sections
    .filter((section) => section.kind === kind)
    .map((section) => section.text)
    .join("\n");

/** Whether a CV shows where skills were used: it has a heading for projects or for work. */
export const showsUse = (sections: CvSection[]): boolean => sections.some((section) => section.kind === "projects" || section.kind === "experience");
