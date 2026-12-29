import type { CvJob } from "@/types/scoring";
import type { CvYears } from "@/types/screening";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const POINT = `(?:(${MONTH})\\.?,?\\s+|(?:\\d{1,2}[/.])?(\\d{1,2})[/.])?((?:19|20)\\d{2})`;
const RANGE = new RegExp(`(?<![\\p{L}\\p{N}])${POINT}\\s*(?:[-–—]|to|until|till)\\s*(?:(present|current|now|today|ongoing|date)|${POINT})(?![\\p{L}\\p{N}])`, "giu");
const STATED = /(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)['’]?\s+(?:of\s+)?(?:[\p{L}-]+\s+){0,4}experience|experience\s*(?:of|:)?\s*(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)/giu;

const WORK_HEADING = /^(?:(?:work|working|professional|employment|career|job|relevant|industry)\s+)*(?:experiences?|history|employment)\b/i;
const OTHER_HEADING = /^(?:education|academic|qualifications?|training|certificat|courses?|awards?|(?:personal |key |academic )?projects?|publications?|volunteer)/i;
const NEUTRAL_HEADING = /^(?:(?:key |technical |core )?skills|summary|profile|about|objective|languages|interests|hobbies|references)\b/i;
const STUDY = /\b(?:university|college|school|bachelor|b\.?sc|m\.?sc|master of|degree|diploma|gcses?|a-levels?|matric|phd)\b/i;

const INTERNSHIP = /\bintern(?:s|ship|ships|ee)?\b|\b(?:work|industrial) placement\b/i;

/** Longest a heading can be; a longer line is text. */
const HEADING_LENGTH = 40;
const LONGEST_CAREER = 50 * 12;

const nowOf = (today: string) => Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;

/** Months since year 0. A year alone is taken as its middle, so "2018 - 2021" is three years. */
function monthOf(name: string | undefined, number: string | undefined, year: string): number {
  const month = name ? MONTHS.indexOf(name.slice(0, 3).toLowerCase()) : number ? Number(number) - 1 : 6;
  return Number(year) * 12 + Math.min(Math.max(month, 0), 11);
}

/** The jobs in a CV with their months and own lines. Study, training and projects are left out. */
export function jobsIn(text: string, today: string): CvJob[] {
  const now = nowOf(today);
  const jobs: CvJob[] = [];
  let section: "work" | "other" | null = null;
  let previous = "";
  for (const line of text.split("\n")) {
    const title = line.replace(/^[^\p{L}]+/u, "");
    if (title.length <= HEADING_LENGTH && !/\d/.test(title)) {
      if (WORK_HEADING.test(title)) section = "work";
      else if (OTHER_HEADING.test(title)) section = "other";
      else if (NEUTRAL_HEADING.test(title)) section = null;
    }
    const study = section === "other" || (section === null && STUDY.test(`${previous} ${line}`));
    // Lines under a job are about it, until the next one's dates.
    if (jobs.length && section === "work" && line.search(RANGE) < 0) jobs[jobs.length - 1].text += `\n${line}`;
    for (const match of study ? [] : line.matchAll(RANGE)) {
      const start = monthOf(match[1], match[2], match[3]);
      // The last month was worked too, when it is named.
      const end = match[4] ? now : monthOf(match[5], match[6], match[7]) + (match[5] || match[6] ? 1 : 0);
      if (start <= now && end >= start && end - start <= LONGEST_CAREER) {
        const own = `${previous}\n${line}`;
        // The title above belongs to this job, not to the one before it.
        const last = jobs.at(-1);
        if (last && previous && last.text.endsWith(`\n${previous}`)) last.text = last.text.slice(0, -previous.length - 1);
        jobs.push({ start, end: Math.min(Math.max(end, start + 1), now + 1), internship: INTERNSHIP.test(own), text: own });
      }
    }
    // A line with its own dates says nothing about the next one.
    if (line.trim()) previous = line.search(RANGE) < 0 ? line : "";
  }
  return jobs;
}

/** Months covered by some jobs, counting time in two of them once. */
export function monthsOf(jobs: Pick<CvJob, "start" | "end">[]): number {
  let total = 0;
  let reached = 0;
  for (const { start, end } of [...jobs].sort((a, b) => a.start - b.start)) {
    total += Math.max(0, end - Math.max(start, reached));
    reached = Math.max(reached, end);
  }
  return total;
}

export const toYears = (months: number) => Math.round((months / 12) * 10) / 10;

/** The years of experience a CV states in words. */
export function statedYears(text: string): number | null {
  const stated = [...text.matchAll(STATED)].map((match) => Number(match[1] ?? match[2])).filter((years) => years > 0 && years <= 50);
  return stated.length ? Math.max(...stated) : null;
}

/**
 * Years of work a CV shows: its job dates added up, counting time in two jobs once; or what it says itself when it
 * gives no dates. Null when neither is there. `today` is yyyy-mm-dd.
 */
export function yearsIn(text: string, today: string): CvYears | null {
  const total = monthsOf(jobsIn(text, today));
  if (total > 0) return { years: toYears(total), from: "dates" };
  const stated = statedYears(text);
  return stated === null ? null : { years: stated, from: "stated" };
}
