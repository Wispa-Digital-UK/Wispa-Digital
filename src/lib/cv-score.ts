import { SOME_SHARE, STRONG_SHARE, nextSteps } from "@/config/scoring";
import { quote, readingProblems, strengthAt } from "@/lib/cv-compare";
import { readFacts, readProfile } from "@/lib/cv-facts";
import { sectionsOf, showsUse } from "@/lib/cv-sections";
import { cleanWords, findPhrase } from "@/lib/cv-words";
import { plural } from "@/lib/text";
import { CV_FACTS, type CategoryScore, type CvFact, type CvFacts, type CvProfile, type ScoreResult, type ScoringSetup, type ScoringSkill, type SkillFinding, type Suggestion } from "@/types/models/scoring";
import type { CvForScoring, CvSection, Scored, ScoreStory, ScoreTotal } from "@/types/scoring";

/*
 * The score of a CV out of 100, worked out from the job's own setup, and what it suggests. It runs here: nothing is
 * sent anywhere, and nobody is moved by it.
 */

/** To one decimal, so 0.6 of a skill's points adds up the way it does on paper. */
export const toTenth = (value: number) => Math.round(value * 10 + 1e-6) / 10;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export const noFacts: CvFacts = { projects: null, work: null, github: null, finalYear: null, extra: null, degree: null, student: null, years: null, internship: null };
const nothingFound: CvFacts = { projects: 0, work: 0, github: false, finalYear: false, extra: false, degree: "other", student: false, years: 0, internship: 0 };
const noProfile: CvProfile = { degree: null, university: null, graduation: null, location: null, linkedin: null, github: null };

/** A CV's parts and facts. `clean` has the person's details taken out, `raw` hasn't. */
export function readForScoring(clean: string, raw: string, answers: string, setup: ScoringSetup, today: string): CvForScoring {
  const sections = sectionsOf(clean.normalize("NFKC"));
  const whole = raw.normalize("NFKC");
  return { sections, answers: answers.normalize("NFKC"), facts: readFacts(sections, whole, setup, today), profile: readProfile(whole, sectionsOf(whole), today) };
}

/** Where a skill stands in some text, leaving out "no experience with X". */
function mention(text: string, words: ReturnType<typeof cleanWords>, sought: readonly string[]): string | null {
  for (const phrase of sought) {
    const match = findPhrase(words, phrase).find(({ start, end }) => strengthAt(text, start, end) !== "denied");
    if (match) return quote(text, match.start, match.end);
  }
  return null;
}

/** Every skill of the setup against the CV, best evidence first: projects and work, then the rest. */
export function findSkills(setup: ScoringSetup, sections: CvSection[], answers: string): SkillFinding[] {
  const read = sections.map(({ kind, text }) => ({ text, words: cleanWords(text), used: kind === "projects" || kind === "experience" }));
  const said = cleanWords(answers);
  const find = (skill: ScoringSkill, used: boolean) => {
    const sought = skill.words.length ? skill.words : [skill.name];
    for (const section of read) {
      const found = section.used === used ? mention(section.text, section.words, sought) : null;
      if (found) return found;
    }
    return null;
  };
  return setup.categories.flatMap((category) =>
    category.skills.map((skill): SkillFinding => {
      const used = find(skill, true);
      const listed = used ? null : find(skill, false);
      const share = used ? 1 : listed ? (skill.lessIfListed ? setup.listedCredit / 100 : 1) : 0;
      return {
        key: skill.key,
        name: skill.name,
        category: category.key,
        points: skill.points * share,
        max: skill.points,
        place: used ? "used" : listed ? "listed" : "none",
        quote: used ?? listed,
        mentioned: !used && !listed && mention(answers, said, skill.words.length ? skill.words : [skill.name]) !== null,
        mustHave: skill.mustHave,
        showGap: skill.showGap,
        inMatrix: skill.inMatrix,
      };
    }),
  );
}

function evidencePoints({ evidence }: ScoringSetup, facts: CvFacts): number {
  return (
    Math.min(evidence.projectMax, (facts.projects ?? 0) * evidence.projectPoints) +
    Math.min(evidence.workPoints, facts.work ?? 0) +
    (facts.github ? evidence.githubPoints : 0) +
    (facts.finalYear ? evidence.finalYearPoints : 0) +
    (facts.extra ? evidence.extraPoints : 0)
  );
}

function educationPoints({ education }: ScoringSetup, facts: CvFacts): number {
  const degree = facts.degree === "relevant" ? education.relevantPoints : facts.degree === "related" ? education.relatedPoints : 0;
  const inBand = education.bandYears === null || facts.student === true || (facts.years !== null && facts.years <= education.bandYears);
  return degree + (inBand ? education.bandPoints : 0);
}

/** The points of each category and in all. A fact that isn't known earns nothing here. */
export function pointsFor(setup: ScoringSetup, skills: Pick<SkillFinding, "category" | "points">[], facts: CvFacts): ScoreTotal {
  const categories = setup.categories.map((category): CategoryScore => {
    const points =
      category.from === "evidence"
        ? evidencePoints(setup, facts)
        : category.from === "education"
          ? educationPoints(setup, facts)
          : sum(skills.filter((skill) => skill.category === category.key).map((skill) => skill.points));
    return { key: category.key, name: category.name, points: toTenth(Math.min(points, category.points)), max: category.points };
  });
  return { categories, total: toTenth(sum(categories.map((category) => category.points))) };
}

/** What a known score suggests, in the order the rules apply. */
export function suggestionFor(setup: ScoringSetup, total: number, missing: string[], facts: Pick<CvFacts, "years" | "student">): Suggestion {
  if (missing.length || total < setup.holdFrom) return "reject";
  if (setup.maxYears !== null && (facts.years ?? 0) > setup.maxYears && !facts.student) return "over_experienced";
  return total >= setup.acceptFrom ? "accept" : "waitlist";
}

/** The facts that aren't known and could change the score or the suggestion of this job. */
export function unclearFacts(setup: ScoringSetup, facts: CvFacts): CvFact[] {
  const { evidence, education, maxYears } = setup;
  const has = (from: "evidence" | "education") => setup.categories.some((category) => category.from === from);
  const limits = [maxYears, has("education") && education.bandPoints > 0 ? education.bandYears : null].filter((limit) => limit !== null);
  const pastLimit = limits.some((limit) => facts.years === null || facts.years > limit);
  const counts: Record<CvFact, boolean> = {
    projects: has("evidence") && evidence.projectPoints > 0 && evidence.projectMax > 0,
    work: has("evidence") && evidence.workPoints > 0,
    github: has("evidence") && evidence.githubPoints > 0,
    finalYear: has("evidence") && evidence.finalYearPoints > 0,
    extra: has("evidence") && evidence.extraPoints > 0,
    degree: has("education") && (education.relevantPoints > 0 || education.relatedPoints > 0),
    // Being a student only matters past a limit, and the years only to someone who isn't one.
    student: pastLimit,
    years: limits.length > 0 && facts.student !== true,
    internship: false,
  };
  return CV_FACTS.filter((fact) => facts[fact] === null && counts[fact]);
}

/** The facts HR can correct for a job: those its score uses, and the years the reports show. */
export const factsInUse = (setup: ScoringSetup): CvFact[] => {
  const used = unclearFacts(setup, noFacts);
  return CV_FACTS.filter((fact) => used.includes(fact) || fact === "years" || fact === "internship");
};

/** A fact as its form field holds it. */
export const factValue = (value: CvFacts[CvFact]): string => (value === null ? "" : typeof value === "boolean" ? (value ? "yes" : "no") : String(value));

/** The least and the most an unknown fact could turn out to be. */
function extremes(setup: ScoringSetup): Record<CvFact, readonly CvFacts[CvFact][]> {
  const { evidence, education, maxYears } = setup;
  return {
    projects: [0, Math.ceil(evidence.projectMax / (evidence.projectPoints || 1))],
    work: [0, evidence.workPoints],
    github: [false, true],
    finalYear: [false, true],
    extra: [false, true],
    degree: ["other", education.relatedPoints > education.relevantPoints ? "related" : "relevant"],
    student: [false, true],
    years: [0, ...[education.bandYears, maxYears].filter((limit) => limit !== null).map((limit) => limit + 0.1)],
    internship: [0],
  };
}

/** Every way the unknown facts could turn out, at their ends. */
function outcomes(setup: ScoringSetup, facts: CvFacts, unclear: CvFact[]): CvFacts[] {
  const ends = extremes(setup);
  return unclear.reduce<CvFacts[]>((all, fact) => all.flatMap((known) => ends[fact].map((value) => ({ ...known, [fact]: value }))), [facts]);
}

/**
 * The score and suggestion of what was found. With facts missing, every way they could turn out is tried: when all of
 * them suggest the same, so does this; otherwise the facts have to be checked first.
 */
export function scoreFound(setup: ScoringSetup, found: Omit<ScoreResult, "facts" | "categories" | "unclear" | "missing">, corrections: Partial<CvFacts>, reviewReasons: string[]): Scored {
  if (!found.readable) {
    const { categories } = pointsFor({ ...setup, education: { ...setup.education, bandPoints: 0 } }, [], nothingFound);
    return { total: 0, high: 0, suggestion: "reject", reviewReasons: [], result: { ...found, facts: found.read, categories, unclear: [], missing: [] } };
  }
  const facts = { ...found.read, ...corrections };
  const missing = found.skills.filter((skill) => skill.mustHave && skill.place === "none").map((skill) => skill.name);
  const unclear = unclearFacts(setup, facts);
  const { categories, total } = pointsFor(setup, found.skills, facts);
  const ways = outcomes(setup, facts, unclear).map((way) => ({ way, total: pointsFor(setup, found.skills, way).total }));
  const suggested = new Set(ways.map((item) => suggestionFor(setup, item.total, missing, item.way)));
  const [only] = suggested;
  return {
    total,
    high: Math.max(total, ...ways.map((item) => item.total)),
    suggestion: suggested.size === 1 ? only : "check",
    reviewReasons,
    result: { ...found, facts, categories, unclear, missing },
  };
}

/** Scores one CV that could be read. */
export function scoreCv(setup: ScoringSetup, clean: string, raw: string, answers: string, corrections: Partial<CvFacts>, today: string): Scored {
  const cv = readForScoring(clean, raw, answers, setup, today);
  const sections = showsUse(cv.sections);
  const reviewReasons = [
    ...readingProblems(clean, `${clean}\n\n${answers}`),
    sections ? null : "The CV has no heading for projects or work that the check knows, so it can’t tell where a skill was used.",
  ].filter((reason) => reason !== null);
  return scoreFound(
    setup,
    { readable: true, problem: null, sections, skills: findSkills(setup, cv.sections, cv.answers), read: cv.facts.facts, quotes: cv.facts.quotes, profile: cv.profile, corrected: false },
    corrections,
    reviewReasons,
  );
}

/** The result for a file no text comes out of. */
export const scoreUnreadable = (setup: ScoringSetup, problem: string): Scored =>
  scoreFound(setup, { readable: false, problem, sections: false, skills: [], read: noFacts, quotes: {}, profile: noProfile, corrected: false }, {}, []);

const list = (names: string[]) => names.join(", ");

const share = (category: CategoryScore) => (category.max ? category.points / category.max : 0);

/** What someone is strong in, in a line. */
export function strengthsOf(result: ScoreResult): string {
  if (!result.readable) return "CV could not be read. Ask for a new one.";
  const strong = result.categories.filter((category) => share(category) >= STRONG_SHARE).map((category) => category.name);
  return strong.length ? `Strong in ${list(strong)}.` : "No category stands out.";
}

/** A result in a line or two, for lists. */
export function headlineOf(result: ScoreResult): string {
  if (!result.readable) return strengthsOf(result);
  const gaps = result.skills.filter((skill) => skill.place === "none" && (skill.showGap || skill.mustHave)).map((skill) => skill.name);
  return [
    strengthsOf(result),
    gaps.length ? `Not found in CV: ${list(gaps.slice(0, 5))}${gaps.length > 5 ? ` and ${gaps.length - 5} more` : ""}.` : null,
  ]
    .filter(Boolean)
    .join(" ");
}

/** The score in words. A skill that isn't there is "not found in CV": the check can't know that someone lacks it. */
export function storyOf(setup: ScoringSetup, result: ScoreResult, suggestion: Suggestion, total: number): ScoreStory {
  if (!result.readable) return { strengths: [], gaps: [], concerns: ["CV could not be read. Ask for a new one.", result.problem].filter((line) => line !== null), next: "Ask them for a new CV." };
  const foundIn = (key: string) => result.skills.filter((skill) => skill.category === key && skill.place !== "none").map((skill) => skill.name);
  const describe = (category: CategoryScore, word: string) => {
    const names = foundIn(category.key);
    return `${category.name}: ${word}, ${category.points} of ${category.max}${names.length ? ` (${list(names)})` : ""}`;
  };
  const strengths = [
    ...result.categories.filter((category) => share(category) >= STRONG_SHARE).map((category) => describe(category, "strong")),
    ...result.categories.filter((category) => share(category) >= SOME_SHARE && share(category) < STRONG_SHARE).map((category) => describe(category, "some exposure")),
  ];
  const gaps = result.skills.filter((skill) => skill.place === "none" && (skill.showGap || skill.mustHave)).map((skill) => `${skill.name}: not found in CV${skill.mentioned ? ", but mentioned in their answers" : ""}`);
  const { years, student, degree, github } = result.facts;
  const counted = factsInUse(setup);
  const listedOnly = result.skills.filter((skill) => skill.place === "listed" && skill.points < skill.max).map((skill) => skill.name);
  const concerns = [
    result.missing.length ? `Must-have not found in CV: ${list(result.missing)}` : null,
    setup.maxYears !== null && years !== null && years > setup.maxYears && !student ? `About ${plural(years, "year")} of professional experience; this job sets ${setup.maxYears} at most` : null,
    degree === "other" && counted.includes("degree") ? "Degree not relevant to this job" : null,
    degree === null && counted.includes("degree") ? "Degree unclear: not found in CV" : null,
    // While it's unclear, it's one of the facts to check instead.
    github === false && counted.includes("github") ? "No GitHub link" : null,
    suggestion !== "check" && total < setup.holdFrom && !result.missing.length ? `Scores ${total}; this job holds people from ${setup.holdFrom}` : null,
    listedOnly.length ? `Only listed, not shown in projects or work: ${list(listedOnly)}` : null,
    result.sections ? null : "No clear projects or work section, so skills count as only listed",
    result.unclear.length ? `Not final: ${plural(result.unclear.length, "fact")} to check` : null,
  ].filter((concern) => concern !== null);
  return { strengths, gaps, concerns, next: nextSteps[suggestion] };
}
