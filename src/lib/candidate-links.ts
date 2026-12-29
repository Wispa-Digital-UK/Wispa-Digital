import type { CandidateLinks, GivenLinks } from "@/types/hiring";
import type { CvProfile } from "@/types/models/scoring";

const pageOn = (site: string) => `(?:[Hh]ttps?://)?(?:\\w+\\.)?${site}\\.com/.+`;

/** What a LinkedIn and a GitHub address look like, for the server and for the form's own check in the browser. */
export const linkPatterns = { linkedin: pageOn("[Ll]inked[Ii]n"), github: pageOn("[Gg]it[Hh]ub") };

export const isPageOn = (site: keyof typeof linkPatterns, address: string) => new RegExp(`^${linkPatterns[site]}$`).test(address.trim());

/** What to show for someone: what they gave or HR corrected, and what their CV says where that is missing. */
export function linksOf(given: GivenLinks, cv: CvProfile | null | undefined): CandidateLinks {
  // The form used to ask for a "Portfolio or LinkedIn URL".
  const linkedin = given.linkedinUrl ?? (given.portfolioUrl && isPageOn("linkedin", given.portfolioUrl) ? given.portfolioUrl : null);
  return {
    location: (given.location ?? cv?.location) || null,
    linkedin: (linkedin ?? cv?.linkedin) || null,
    github: (given.githubUrl ?? cv?.github) || null,
  };
}

/**
 * What to keep for a detail HR saved: untouched ones stay as they were, so the CV goes on filling them in. An emptied
 * one is kept as empty, or the CV's would come back.
 */
export const linkToKeep = (kept: string | null, shown: string | null, saved: string | null) => (saved === shown ? kept : (saved ?? ""));
