import { APPLICATION_WAITING_DAYS, DEADLINE_SOON_DAYS, jobStatusChanges, QUIET_JOB_DAYS } from "@/config/hiring";
import { applicantsHref, jobsHref } from "@/lib/hiring-links";
import { formatMoney } from "@/lib/utils";
import type { HiringAttentionItem, JobDeadline } from "@/types/hiring";
import type { JobOpening } from "@/types/models/content";
import { JOB_STATUS_CHANGES, type ApplicantOverview, type JobOverview, type JobStatus, type JobStatusChange } from "@/types/models/hiring";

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

/** The pay the site shows: the typed text when there is one, otherwise the range in pounds; null for neither. */
export function salaryLabel({ salaryRange, salaryMin: min, salaryMax: max }: Pick<JobOpening, "salaryRange" | "salaryMin" | "salaryMax">): string | null {
  if (salaryRange) return salaryRange;
  if (min !== null && max !== null) return min === max ? formatMoney(min) : `${formatMoney(min)}–${formatMoney(max)}`;
  if (min !== null) return `From ${formatMoney(min)}`;
  if (max !== null) return `Up to ${formatMoney(max)}`;
  return null;
}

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
 * The Overview’s "Needs attention" list: one line per kind of waiting work, the most pressing first, each with how
 * many and where to deal with it. Parts the person can’t see are passed as null and left out.
 */
export function hiringAttention(jobs: JobOverview | null, applicants: ApplicantOverview | null): HiringAttentionItem[] {
  const items: HiringAttentionItem[] = [];
  if (applicants) {
    const fresh = applicants.new - applicants.waiting;
    items.push(
      {
        key: "waiting",
        tone: "danger",
        count: applicants.waiting,
        label: phrase(applicants.waiting, "new application", "new applications") + ` waiting ${APPLICATION_WAITING_DAYS}+ days`,
        href: applicantsHref({ status: "new" }),
      },
      { key: "new", tone: "accent", count: fresh, label: phrase(fresh, "new application to review", "new applications to review"), href: applicantsHref({ status: "new" }) },
    );
  }
  if (jobs) {
    items.push(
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
