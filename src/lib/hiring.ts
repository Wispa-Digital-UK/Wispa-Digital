import { DEADLINE_SOON_DAYS, jobStatusChanges, locationCountries, QUIET_JOB_DAYS, salaryPeriods } from "@/config/hiring";
import { COMPARE } from "@/config/scoring";
import { namesList } from "@/lib/interviews";
import { applicantsHref, filteredHref, hiringPaths, interviewsHref, jobsHref } from "@/lib/hiring-links";
import { formatMoney } from "@/lib/utils";
import type { BulkPerson, HiringAttentionItem, HiringTodo, JobDeadline, JobPay } from "@/types/hiring";
import { JOB_STATUS_CHANGES, type JobStatus, type JobStatusChange } from "@/types/models/hiring";

/** Where a status change takes a job, or null when it doesn't apply to the job's status. */
export function nextJobStatus(status: JobStatus, change: JobStatusChange): JobStatus | null {
  const rule = jobStatusChanges[change];
  return rule.from.includes(status) ? rule.to : null;
}

/** The status changes a job can take now, in menu order. */
export const jobStatusChangesFor = (status: JobStatus): JobStatusChange[] =>
  JOB_STATUS_CHANGES.filter((change) => nextJobStatus(status, change) !== null);

/** A free slug for a copy of a job: "<slug>-copy", then "-copy-2", "-copy-3"…, kept within the slug's length limit. */
export function copySlug(slug: string, taken: ReadonlySet<string>, max = 120): string {
  for (let n = 1; ; n += 1) {
    const suffix = n === 1 ? "-copy" : `-copy-${n}`;
    const candidate = `${slug.slice(0, max - suffix.length).replace(/-+$/, "")}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** Why these people can't be compared side by side, or null when they can: the comparison is made from the job's scoring setup. */
export function compareProblem(people: readonly Pick<BulkPerson, "name" | "jobId" | "score" | "oldScoring">[]): string | null {
  const jobs = new Set(people.map((person) => person.jobId));
  if (people.length < COMPARE.from || people.length > COMPARE.to || jobs.size > 1 || jobs.has(null)) return `Pick ${COMPARE.from} to ${COMPARE.to} people from one job to compare.`;
  const old = people.filter((person) => person.oldScoring).map((person) => person.name);
  if (old.length) return `${namesList(old)} ${old.length === 1 ? "has" : "have"} an old score. Approve this job’s scoring setup to compare.`;
  const unscored = people.filter((person) => person.score === null).map((person) => person.name);
  return unscored.length ? `${namesList(unscored)} ${unscored.length === 1 ? "has" : "have"} no score yet.` : null;
}

/** The pay the site shows: the typed text when there is one, otherwise the range with its period; null for neither. */
export function salaryLabel({ salaryRange, salaryMin: min, salaryMax: max, salaryCurrency, salaryPeriod }: JobPay): string | null {
  if (salaryRange) return salaryRange;
  const money = (amount: number) => formatMoney(amount, salaryCurrency);
  const period = salaryPeriods[salaryPeriod];
  if (min !== null && max !== null) return `${min === max ? money(min) : `${money(min)}–${money(max)}`} ${period}`;
  if (min !== null) return `From ${money(min)} ${period}`;
  if (max !== null) return `Up to ${money(max)} ${period}`;
  return null;
}

/** The country a place is in, as two letters; undefined when its name doesn’t say. */
export const countryOf = (location: string): string | undefined => locationCountries.find((place) => place.pattern.test(location))?.country;

/** Whole days from `today` to `day` (both yyyy-mm-dd); negative once it has passed. */
export const daysUntil = (day: string, today: string) => Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);

/** How close a job's application deadline is, judged against `today` (yyyy-mm-dd in the team's zone). */
export function deadlineStatus(closesAt: string | null, today: string): JobDeadline {
  if (!closesAt) return { state: "none", days: null, label: "No deadline" };
  const days = daysUntil(closesAt, today);
  if (days < 0) return { state: "passed", days, label: "Passed" };
  if (days === 0) return { state: "today", days, label: "Closes today" };
  return { state: days <= DEADLINE_SOON_DAYS ? "soon" : "upcoming", days, label: days === 1 ? "1 day left" : `${days} days left` };
}

/** True when publishing or reopening a job now would put it on the site with a deadline already gone. */
export const deadlinePassed = (closesAt: string | null, today: string) => Boolean(closesAt && closesAt < today);

/** "1 paused job", "3 paused jobs": the phrase that goes after a count. */
const phrase = (count: number, one: string, many: string) => (count === 1 ? one : many);

/**
 * The Overview’s "To do" list: one line per kind of waiting work, the most pressing first, each with how many and
 * where to deal with it. Parts the person can’t see are passed as null and left out.
 */
export function hiringAttention({ jobs, applicants, toCheck, interviews, duplicates }: HiringTodo): HiringAttentionItem[] {
  const items: HiringAttentionItem[] = [];
  if (applicants) {
    const { ready, unread, toBook, waiting, late, offersEnding } = applicants;
    items.push(
      { key: "late", tone: "danger", count: late, label: phrase(late, "person waiting too long", "people waiting too long"), href: applicantsHref({ late: "yes" }) },
      { key: "offers", tone: "danger", count: offersEnding, label: phrase(offersEnding, "offer about to run out", "offers about to run out"), href: hiringPaths.offers },
      {
        key: "ready",
        tone: waiting ? "danger" : "accent",
        count: ready,
        label: phrase(ready, "CV ready to review", "CVs ready to review"),
        href: filteredHref({ view: "all", status: "new" }),
      },
      { key: "check", tone: "warning", count: toCheck, label: phrase(toCheck, "CV with facts to check", "CVs with facts to check"), href: filteredHref({ view: "check" }) },
      { key: "unread", tone: "accent", count: unread, label: phrase(unread, "new application without a score to read", "new applications without a score to read"), href: applicantsHref({ status: "new" }) },
      { key: "book", tone: "warning", count: toBook, label: phrase(toBook, "interview to book", "interviews to book"), href: hiringPaths.shortlisted },
      { key: "duplicates", tone: "warning", count: duplicates, label: phrase(duplicates, "possible duplicate", "possible duplicates"), href: hiringPaths.duplicates },
    );
  }
  if (interviews) {
    const { feedback, awaiting } = interviews;
    items.push(
      { key: "awaiting", tone: "warning", count: awaiting, label: phrase(awaiting, "person in Interviewing needs a next step", "people in Interviewing need a next step"), href: interviewsHref({ view: "awaiting" }) },
      { key: "feedback", tone: "warning", count: feedback, label: phrase(feedback, "interview waiting for feedback", "interviews waiting for feedback"), href: interviewsHref({ view: "feedback" }) },
    );
  }
  if (jobs) {
    items.push(
      { key: "approve", tone: "warning", count: jobs.toApprove, label: phrase(jobs.toApprove, "job waiting for approval", "jobs waiting for approval"), href: hiringPaths.offers },
      { key: "filled", tone: "accent", count: jobs.filled, label: phrase(jobs.filled, "open job has every position filled: close it?", "open jobs have every position filled: close them?"), href: jobsHref({ status: "open" }) },
      {
        key: "passed",
        tone: "warning",
        count: jobs.deadlinePassed,
        label: phrase(jobs.deadlinePassed, "open job past its deadline", "open jobs past their deadline") + ", hidden from Careers",
        href: jobsHref({ status: "open" }),
      },
      {
        key: "soon",
        tone: "warning",
        count: jobs.closingSoon,
        label: phrase(jobs.closingSoon, "job closes", "jobs close") + ` within ${DEADLINE_SOON_DAYS} days`,
        href: jobsHref({ status: "open" }),
      },
      {
        key: "quiet",
        tone: "neutral",
        count: jobs.quiet,
        label: phrase(jobs.quiet, "open job has", "open jobs have") + ` had no applicants in ${QUIET_JOB_DAYS} days`,
        href: jobsHref({ status: "open" }),
      },
      { key: "draft", tone: "neutral", count: jobs.draft, label: phrase(jobs.draft, "draft waiting to be published", "drafts waiting to be published"), href: jobsHref({ status: "draft" }) },
      { key: "paused", tone: "neutral", count: jobs.paused, label: phrase(jobs.paused, "paused job", "paused jobs"), href: jobsHref({ status: "paused" }) },
    );
  }
  return items.filter((item) => item.count > 0);
}
