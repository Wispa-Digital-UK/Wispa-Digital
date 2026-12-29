import { quote } from "@/lib/cv-compare";
import { fitting, sentencesOf } from "@/lib/cv-excerpt";
import { CONTACT_LINES, placeIn } from "@/lib/cv-place";
import { textOf } from "@/lib/cv-sections";
import { cleanWords, findAny } from "@/lib/cv-words";
import { jobsIn, monthsOf, statedYears, toYears } from "@/lib/cv-years";
import type { CvFacts, CvProfile, ScoringSetup } from "@/types/models/scoring";
import type { CvSection, FactsRead } from "@/types/scoring";

/*
 * Facts about someone's projects, work and study, read from their CV. One that isn't clear is null, for HR to fill in:
 * nothing is guessed.
 */

const FINAL_YEAR = /\bfinal[- ]year (?:project|thesis)\b|\bfyp\b|\bcapstone\b|\bgraduation project\b/i;
const DEGREE = /\b(?:bachelor(?:['’]?s)?|master(?:['’]?s)?|b\.?\s?sc|m\.?\s?sc|b\.?s|m\.?s|b\.?e|b\.?\s?tech|b\.?\s?eng|m\.?\s?eng|bba|mba|m\.?\s?phil|ph\.?\s?d|undergraduate|degree|bscs|bsse|bsit|bsai)\b\.?/i;
const STUDYING = /\b(?:expected|anticipated|currently (?:studying|enrolled|pursuing)|pursuing|undergraduate student|final[- ]year (?:[a-z]+ ){0,2}student|(?:1st|2nd|3rd|[4-8]th|current) semester)\b/i;
const OPEN_ENDED = /(?:19|20)\d{2}\s*(?:[-–—]|to|until|till)\s*(?:present|current|now|today|ongoing|date)\b/i;
const YEAR = /\b(?:19|20)\d{2}\b/g;
const NUMBERED = /^\s*(?:project\s*#?\s*)?\d{1,2}\s*[.):-]\s+\S/i;
const BULLET = /^\s*[•▪●◦‣∙·*–-]\s+/;
const SITE_LINK = (site: string) => new RegExp(`\\b(?:https?://)?(?:www\\.)?${site}\\.[a-z.]{2,20}/[^\\s<>()|,]+`, "i");

const LINKEDIN = /\b(?:https?:\/\/)?(?:\w+\.)?linkedin\.com\/(?:in|pub)\/[^\s<>()|,]+/i;

const DATE = String.raw`(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?,?\s+|\d{1,2}\/)?(?:19|20)\d{2}\b`;
const DATES_FIRST = new RegExp(`^${DATE}(?:\\s*(?:[-–—]|to)\\s*(?:${DATE}|present|now|current))?[\\s:|,–—-]*`, "i");
const DATES_LAST = new RegExp(`[\\s,|–—-]*[([]?\\s*(?:(?:expected|graduated|class of|since|from)\\s+)?\\b${DATE}.*$`, "i");

/** Most of a job or of the projects quoted for one person. */
const QUOTED = { work: 300, projects: 300 };

/** Longest a project's title can be; a longer line describes it. */
const TITLE_LENGTH = 90;

/** Every word that makes something relevant to the job: its own list and its skills. */
const relevantWords = (setup: ScoringSetup): string[] => [
  ...setup.evidence.words,
  ...setup.categories.flatMap((category) => category.skills.flatMap((skill) => (skill.words.length ? skill.words : [skill.name]))),
];

const mentions = (text: string, words: readonly string[]) => findAny(cleanWords(text), words);

/** Each project's lines, or null when the CV doesn't make clear where one ends and the next begins. */
function projectBlocks(text: string): string[] | null {
  const lines = text.split("\n").filter((line) => line.trim());
  if (lines.length === 0) return null;
  const starts = (test: (line: string, index: number) => boolean) => lines.flatMap((line, index) => (test(line, index) ? [index] : []));
  const cut = (at: number[]) => at.map((from, index) => lines.slice(from, at[index + 1]).join("\n"));

  const numbered = starts((line) => NUMBERED.test(line));
  if (numbered[0] === 0) return cut(numbered);

  // A title, then its bullets. A title that could be the end of a bullet above makes the count unsure.
  const titles = starts((line) => !BULLET.test(line));
  const clear =
    titles[0] === 0 &&
    titles.every((at) => {
      const line = lines[at].trim();
      return line.length <= TITLE_LENGTH && /^[\p{Lu}\p{N}"“]/u.test(line) && !/[.,;]$/.test(line) && at + 1 < lines.length && BULLET.test(lines[at + 1]);
    });
  return clear ? cut(titles) : null;
}

function degreeIn(education: string, setup: ScoringSetup): { fit: CvFacts["degree"]; line: string | null } {
  const lines = education.split("\n").filter((line) => DEGREE.test(line));
  for (const [fit, words] of [["relevant", setup.education.relevantDegrees], ["related", setup.education.relatedDegrees]] as const) {
    const line = lines.find((item) => mentions(item, words));
    if (line) return { fit, line };
  }
  return lines.length ? { fit: "other", line: lines[0] } : { fit: null, line: null };
}

/** A student, finished, or not clear. */
function studentIn(education: string, summary: string, today: string): { student: boolean | null; year: string | null } {
  const thisYear = Number(today.slice(0, 4));
  const years = [...education.matchAll(YEAR)].map(([year]) => Number(year));
  const last = years.length ? Math.max(...years) : null;
  const year = last === null ? null : String(last);
  if (STUDYING.test(education) || OPEN_ENDED.test(education) || STUDYING.test(summary) || (last !== null && last > thisYear)) return { student: true, year };
  return { student: last !== null && last < thisYear ? false : null, year };
}

/** What a CV says about the facts a job counts. `raw` is the CV with its links still whole; `today` is yyyy-mm-dd. */
export function readFacts(sections: CvSection[], raw: string, setup: ScoringSetup, today: string): FactsRead {
  const whole = sections.map((section) => section.text).join("\n");
  const words = relevantWords(setup);
  const quotes: FactsRead["quotes"] = {};
  const projectText = textOf(sections, "projects");
  const workText = textOf(sections, "experience");
  const education = textOf(sections, "education");

  const projects = projectBlocks(projectText)?.filter((block) => mentions(block, words)) ?? null;
  if (projects?.length) quotes.projects = fitting(projects.map((block) => sentencesOf(block)[0]), QUOTED.projects, "; ");

  // Jobs are read from the work section, under its own heading, so study is never counted as work.
  const jobs = workText ? jobsIn(`Experience\n${workText}`, today) : [];
  const relevantJobs = jobs.filter((job) => mentions(job.text, words));
  const { workPoints, workMonths } = setup.evidence;
  const work = jobs.length ? Math.round(workPoints * Math.min(1, monthsOf(relevantJobs) / workMonths)) : null;
  // The heading added above can be part of the first job's lines.
  if (relevantJobs.length) quotes.work = fitting(sentencesOf(relevantJobs[0].text.replace(/^Experience\n/, "").trim()), QUOTED.work, " ");

  const internships = jobs.filter((job) => job.internship);
  const professional = jobs.filter((job) => !job.internship);
  const stated = jobs.length ? null : statedYears(whole);

  const link = SITE_LINK("github").exec(raw);
  const nearTop = raw.split("\n").slice(0, CONTACT_LINES).join("\n");
  if (link) quotes.github = link[0];

  // Read from the whole CV, where it can be a heading.
  const prose = raw.replace(/\bhttps?:\/\/\S+/g, "");
  const finalYear = FINAL_YEAR.exec(prose);
  if (finalYear) quotes.finalYear = quote(prose, finalYear.index, finalYear.index + finalYear[0].length);
  const extra = mentions(whole, setup.evidence.extraWords);
  if (extra) quotes.extra = quote(whole, extra.start, extra.end);

  const degree = degreeIn(education, setup);
  if (degree.line) quotes.degree = degree.line.trim().slice(0, 200);
  const { student } = studentIn(education, textOf(sections, "summary"), today);

  return {
    facts: {
      projects: projects ? projects.length : null,
      work,
      // The word alone, up among the contact details, is probably a link whose address isn't in the text.
      github: link ? true : /github/i.test(nearTop) ? null : false,
      finalYear: Boolean(finalYear),
      extra: Boolean(extra),
      degree: degree.fit,
      student,
      years: jobs.length ? toYears(monthsOf(professional)) : stated,
      internship: jobs.length ? toYears(monthsOf(internships)) : null,
    },
    quotes,
  };
}

const PLACE_OF_STUDY = /\b(?:university|college|institute|school)\b/i;

/** The degree and where it was taken, told apart when they share a line. */
function studyOf(lines: string[]): Pick<CvProfile, "degree" | "university"> {
  const degree = lines.find((line) => DEGREE.test(line)) ?? null;
  const line = degree && PLACE_OF_STUDY.test(degree) ? degree : lines.find((item) => PLACE_OF_STUDY.test(item));
  const university = line?.split(/\s*[,|;•]\s*|\s+[–—-]\s+/).find((piece) => PLACE_OF_STUDY.test(piece)) ?? null;
  // The years have their own column.
  const tidy = (text: string | null) => text?.trim().replace(DATES_FIRST, "").replace(DATES_LAST, "").replace(/^[\s,|;•–—-]+|[\s,|;•.–—-]+$/g, "").slice(0, 160) || null;
  // Up to the university when the degree comes first; otherwise the line as it is.
  const before = degree && line === degree && university ? degree.slice(0, degree.indexOf(university)) : null;
  return { degree: tidy(before && DEGREE.test(before) ? before : degree), university: tidy(university) };
}

/** Details for the reports that the comparison itself never sees. */
export function readProfile(raw: string, sections: CvSection[], today: string): CvProfile {
  const education = textOf(sections, "education");
  const lines = education.split("\n").map((line) => line.trim());
  // The degree's own years when it has them: a later one can be a certificate's.
  const ended = lines.find((line) => DEGREE.test(line))?.match(YEAR)?.at(-1);
  return {
    ...studyOf(lines),
    graduation: ended ?? studentIn(education, "", today).year,
    location: placeIn(raw),
    linkedin: LINKEDIN.exec(raw)?.[0] ?? null,
    github: SITE_LINK("github").exec(raw)?.[0] ?? null,
  };
}
