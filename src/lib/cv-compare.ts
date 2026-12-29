import { VERDICT_POINTS } from "@/config/screening";
import { shownBy, soughtIn, termsOf } from "@/lib/cv-terms";
import { yearsIn } from "@/lib/cv-years";
import { plural } from "@/lib/text";
import type { ScreeningCriteria, ScreeningPart } from "@/types/models/hiring";
import type { ScreeningAssessment } from "@/types/models/screening";
import type { CvAssessment, CvHit, CvMaterial, RequirementMatch } from "@/types/screening";

/*
 * Compares a CV with what a job asks for, by rules that run here: nothing is sent anywhere. It finds words and other
 * names for them (config/cv-words.ts); it doesn't understand a CV the way a person does, which is why every match
 * shows the CV's own words and people decide.
 */

const QUOTE_LENGTH = 180;
const NEGATIVE = /\b(?:no|not|never|without|lack(?:s|ing)?|don['’]t|haven['’]t)\b(?!\s+only\b)/i;
const BASIC = /\b(?:basics?|beginner|novice)\b|^\W*(?:currently\s+)?learning\b/i;
const YEARS_ASKED = /\b\d{1,2}\s*\+?\s*(?:[-–]\s*\d{1,2}\s*)?(?:years?|yrs?)\b/gi;
const AIMED_AT_SCREENING =
  /\b(?:ignore|disregard|forget)\b.{0,30}\b(?:instructions?|prompts?|criteria)\b|\b(?:give|assign|award|rate)\b.{0,40}\b(?:high(?:est)?|perfect|full|maximum|top|100%?)\s+(?:score|rating|marks?|match)\b|\b(?:language model|as an ai|ai (?:screener|reviewer|recruiter)|note to (?:the )?(?:ai|ats))\b/i;
const CV_WORDS = /\b(?:experience|education|skills?|employment|work(?:ed|ing)?|projects?|qualifications?)\b/i;
const ENGLISH = /\b(?:the|and|of|in|to|with|for|a|as|on|at)\b/gi;

const average = (values: number[]) => (values.length ? values.reduce((total, value) => total + value, 0) / values.length : null);

/** The CV's words around a match, on one line. */
export function quote(source: string, start: number, end: number): string {
  let from = source.lastIndexOf("\n", start - 1) + 1;
  let to = source.indexOf("\n", end);
  if (to < 0) to = source.length;
  if (to - from > QUOTE_LENGTH) {
    const lineEnd = to;
    if (start - from > 60) from = source.indexOf(" ", start - 60) + 1;
    to = Math.min(lineEnd, from + QUOTE_LENGTH);
    if (to < lineEnd) to = Math.max(source.lastIndexOf(" ", to), Math.min(end, to));
  }
  return source.slice(from, to).replace(/\s+/g, " ").trim();
}

/** Whether the words around a match take it back ("no experience with X") or play it down ("basic X"). */
export function strengthAt(source: string, start: number, end: number): CvHit["strength"] {
  const before = source.slice(Math.max(0, start - 80), start).split(/[,;.•|\n]/).at(-1) ?? "";
  const after = source.slice(end, end + 30).split(/[,;.•|\n]/)[0];
  if (NEGATIVE.test(before)) return "denied";
  return BASIC.test(before) || BASIC.test(after) ? "basic" : "clear";
}

/** The closest group of words in the text that shows the most of what is sought. */
function closest(hits: CvHit[], reach: number): { found: number; hits: CvHit[] } {
  let best: { found: number; hits: CvHit[] } = { found: 0, hits: [] };
  for (let from = 0; from < hits.length; from += 1) {
    const names = new Set<string>();
    const group: CvHit[] = [];
    for (let at = from; at < hits.length && hits[at].place - hits[from].place <= reach; at += 1) {
      if (names.has(hits[at].name)) continue;
      names.add(hits[at].name);
      group.push(hits[at]);
      const shorter = names.size === best.found && hits[at].end - group[0].start < best.hits[best.hits.length - 1].end - best.hits[0].start;
      if (names.size > best.found || shorter) best = { found: names.size, hits: [...group] };
    }
  }
  return best;
}

/** One way of meeting a requirement against the CV. */
function lookFor(sought: string[], source: string, index: Map<string, CvHit[]>): RequirementMatch {
  const hits = sought
    .flatMap((name) => index.get(name) ?? [])
    .filter((hit) => hit.strength !== "denied")
    .sort((a, b) => a.place - b.place);
  const quoted = (group: CvHit[]) => quote(source, group[0].start, Math.max(...group.map((hit) => hit.end)));
  const reach = 10 + sought.length * 4;
  const enough = sought.length <= 3 ? sought.length : Math.ceil(sought.length * 0.75);

  const plain = hits.filter((hit) => hit.strength === "clear");
  // The thing itself is the better quote; something that implies it counts just as much.
  const direct = closest(
    plain.filter((hit) => !hit.through),
    reach,
  );
  if (direct.found >= enough) return { verdict: "met", evidence: quoted(direct.hits), note: "The CV mentions this." };
  const clear = closest(plain, reach);
  if (clear.found >= enough) {
    const related = [...new Set(clear.hits.map((hit) => hit.through).filter((word) => word !== null))];
    return { verdict: "met", evidence: quoted(clear.hits), note: `Related skill found: ${related.join(", ")}` };
  }
  const any = closest(hits, reach);
  if (any.found >= enough) return { verdict: "partial", evidence: quoted(any.hits), note: "The CV mentions this at a basic level." };
  if (sought.length >= 3 && any.found >= Math.ceil(sought.length * 0.6)) return { verdict: "partial", evidence: quoted(any.hits), note: "The CV mentions part of this." };
  if (sought.length > 1 && new Set(hits.map((hit) => hit.name)).size === sought.length) {
    return { verdict: "partial", evidence: quoted(any.hits), note: "The CV has these words, but not together." };
  }
  return { verdict: "not_found", evidence: null, note: "The CV doesn’t mention this in words the check knows." };
}

/** The different ways to meet a requirement: "React, Vue or Angular" is any one of the three. */
function waysToMeet(text: string): string[] {
  const ways = text.split(/\s+or\s+/i);
  if (ways.length === 1) return ways;
  const pieces = ways.flatMap((way) => way.split(/\s*,\s*/)).filter((piece) => piece.trim());
  return pieces.every((piece) => soughtIn(piece).length <= 2) ? pieces : ways;
}

function judge(requirement: string, source: string, index: Map<string, CvHit[]>): RequirementMatch {
  const text = requirement.replace(YEARS_ASKED, " ");
  const matches = waysToMeet(text).map((way) => lookFor(soughtIn(way), source, index));
  const best = matches.find((match) => match.verdict === "met") ?? matches.find((match) => match.verdict === "partial") ?? matches[0];
  if (best.verdict === "met" && text !== requirement) return { ...best, verdict: "partial", note: "The CV mentions it, but the number of years for it isn’t checked. Ask them." };
  return best;
}

/** Everything a job asks for, part by part. */
const requirementsOf = (criteria: ScreeningCriteria): { part: ScreeningPart; text: string }[] => {
  const list = (part: ScreeningPart, items: string[]) => items.map((text) => ({ part, text }));
  return [
    ...list("required", criteria.requiredSkills),
    ...list("preferred", criteria.preferredSkills),
    ...list("qualifications", [...criteria.certifications, ...criteria.qualifications]),
    ...list("portfolio", criteria.portfolio),
  ];
};

function summaryOf(assessments: ScreeningAssessment[], years: number | null): string {
  const tally = (part: ScreeningPart, label: string) => {
    const items = assessments.filter((item) => item.part === part);
    return items.length ? `${items.filter((item) => item.verdict !== "not_found").length} of ${items.length} ${label}` : null;
  };
  const shown = [tally("required", "required skills"), tally("preferred", "preferred skills")].filter(Boolean).join(" and ");
  return [shown ? `The CV mentions ${shown}.` : "The job lists no skills to look for.", years === null ? "Its years of work aren’t clear." : `It shows about ${plural(years, "year")} of work.`].join(" ");
}

/** Why a CV should be read by a person whatever its score. `source` is everything the check read, the CV included. */
export function readingProblems(cv: string, source: string): string[] {
  const words = cv.match(/\p{L}+/gu)?.length ?? 0;
  return [
    CV_WORDS.test(cv) ? null : "The file doesn’t look like a CV.",
    (cv.match(ENGLISH)?.length ?? 0) < words * 0.03 ? "The CV doesn’t seem to be in English, or is only a list of words, so the check may have missed things." : null,
    AIMED_AT_SCREENING.test(source) ? "The CV contains text aimed at automated screening. Read it yourself before trusting the score." : null,
  ].filter((reason) => reason !== null);
}

/** Compares one CV with a job. `today` is yyyy-mm-dd, for jobs that run to the present. */
export function compareCv(criteria: ScreeningCriteria, material: CvMaterial, today: string): CvAssessment {
  const source = [material.cv, material.answers, material.coverLetter, material.portfolio].filter(Boolean).join("\n\n").normalize("NFKC");
  const index = new Map<string, CvHit[]>();
  termsOf(source, true).forEach((term, place) => {
    for (const name of shownBy(term)) {
      const hits = index.get(name) ?? [];
      hits.push({ name, place, start: term.start, end: term.end, strength: strengthAt(source, term.start, term.end), through: name === term.name ? null : term.raw.replace(/\s+/g, " ") });
      index.set(name, hits);
    }
  });

  const assessments = requirementsOf(criteria).map(({ part, text }): ScreeningAssessment => ({ part, requirement: text, ...judge(text, source, index) }));
  const partScore = (part: ScreeningPart) => average(assessments.filter((item) => item.part === part).map((item) => VERDICT_POINTS[item.verdict]));
  const wanted = criteria.minExperienceYears || null;
  const found = yearsIn(material.cv.normalize("NFKC"), today);
  const years = found?.years ?? null;

  const reviewReasons = [
    ...readingProblems(material.cv, source),
    wanted !== null && years === null ? "The CV doesn’t make clear how many years of experience they have, so it isn’t counted in the score." : null,
  ].filter((reason) => reason !== null);

  return {
    parts: {
      required: partScore("required"),
      experience: wanted === null || years === null ? null : Math.min(1, years / wanted),
      preferred: partScore("preferred"),
      portfolio: partScore("portfolio"),
      qualifications: partScore("qualifications"),
    },
    assessments,
    matchedSkills: assessments.filter((item) => item.verdict !== "not_found" && (item.part === "required" || item.part === "preferred")).map((item) => item.requirement),
    experienceYears: years,
    experienceSummary: found
      ? found.from === "dates"
        ? "Added up from the job dates in the CV, whatever the job was."
        : "That is what the CV says; it gives no job dates to add up."
      : null,
    summary: summaryOf(assessments, years),
    reviewReasons,
  };
}
