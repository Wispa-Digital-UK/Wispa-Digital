import { jobLists } from "@/config/careers";
import { employmentTypes, labelFor, workModes } from "@/config/options";
import { siteUrl } from "@/config/site";
import { jobPath } from "@/lib/content-paths";
import { countryOf, salaryLabel } from "@/lib/hiring";
import { escapeHtml } from "@/lib/text";
import type { EmploymentType } from "@/types/config";
import type { JobOpening } from "@/types/models/content";
import type { PublicJob } from "@/types/services";
import type { FilterOption, JobListing } from "@/types/site";

export const jobTypeLabel = (job: Pick<JobOpening, "employmentType">) => labelFor(employmentTypes, job.employmentType);

export const workModeLabel = (job: Pick<JobOpening, "workMode">) => labelFor(workModes, job.workMode);

/** The full address of a job's page, for sharing and structured data. */
export const jobUrl = (slug: string) => `${siteUrl}${jobPath(slug)}`;

/* Badges sit on dark and light bands, so each tone has a lighter text for dark and a deeper one for light. */
const tone = {
  sky: "bg-sky-400/10 text-sky-300 ring-sky-400/30 in-[.theme-light]:bg-sky-600/10 in-[.theme-light]:text-sky-800 in-[.theme-light]:ring-sky-700/25",
  fuchsia:
    "bg-fuchsia-400/10 text-fuchsia-300 ring-fuchsia-400/30 in-[.theme-light]:bg-fuchsia-600/10 in-[.theme-light]:text-fuchsia-800 in-[.theme-light]:ring-fuchsia-700/25",
  amber: "bg-amber-400/10 text-amber-300 ring-amber-400/30 in-[.theme-light]:bg-amber-600/10 in-[.theme-light]:text-amber-800 in-[.theme-light]:ring-amber-700/25",
  lime: "bg-lime-400/10 text-lime-300 ring-lime-400/30 in-[.theme-light]:bg-lime-600/10 in-[.theme-light]:text-lime-800 in-[.theme-light]:ring-lime-700/25",
  violet:
    "bg-violet-400/10 text-violet-300 ring-violet-400/30 in-[.theme-light]:bg-violet-600/10 in-[.theme-light]:text-violet-800 in-[.theme-light]:ring-violet-700/25",
  rose: "bg-rose-400/10 text-rose-300 ring-rose-400/30 in-[.theme-light]:bg-rose-600/10 in-[.theme-light]:text-rose-800 in-[.theme-light]:ring-rose-700/25",
};

/** Badge colours that don't belong to a department. */
export const jobBadgeTones = {
  plain: "bg-fg/5 text-fg-2 ring-line-2",
  salary:
    "bg-emerald-400/10 text-emerald-300 ring-emerald-400/30 in-[.theme-light]:bg-emerald-600/10 in-[.theme-light]:text-emerald-800 in-[.theme-light]:ring-emerald-700/25",
};

const departmentTones: Record<string, string> = {
  engineering: tone.sky,
  development: tone.sky,
  design: tone.fuchsia,
  marketing: tone.amber,
  operations: tone.lime,
  content: tone.rose,
  ai: tone.violet,
};

const fallbackTones = Object.values(tone);

/** A department's badge colour. Departments without a fixed colour get one from their name, so it matches on every page. */
export function departmentTone(department: string): string {
  const key = department.trim().toLowerCase();
  const sum = [...key].reduce((total, char) => total + char.charCodeAt(0), 0);
  return departmentTones[key] ?? fallbackTones[sum % fallbackTones.length];
}

/** The fields a job's card shows, so the Careers page doesn't send each description to the browser. */
export const toJobListing = (job: JobOpening): JobListing => ({
  id: job.id,
  slug: job.slug,
  title: job.title,
  department: job.department,
  location: job.location,
  employmentType: job.employmentType,
  workMode: job.workMode,
  salaryRange: salaryLabel(job),
  summary: job.summary,
});

/** The rows of a job's summary card. */
/** Departments match by name, ignoring case and stray spaces, so a page's listed "design" finds jobs in "Design". */
export const inDepartment = (job: Pick<JobOpening, "department">, department: string) =>
  job.department.trim().toLowerCase() === department.trim().toLowerCase();

/** The department filters: those the page lists, then any other department with an open role, each with its count. */
export function departmentFilters(listed: string[], jobs: JobListing[]): FilterOption[] {
  const names: string[] = [];
  for (const name of [...listed, ...jobs.map((job) => job.department)]) {
    const label = name.trim();
    if (label && !names.some((taken) => taken.toLowerCase() === label.toLowerCase())) names.push(label);
  }
  return names.map((label) => ({ label, count: jobs.filter((job) => inDepartment(job, label)).length }));
}

/** Up to `count` other openings: those in the same department first, then the rest in the order the admin set. */
export function relatedJobs(jobs: JobOpening[], job: JobOpening, count = 3): JobOpening[] {
  const others = jobs.filter((j) => j.id !== job.id);
  const same = others.filter((j) => inDepartment(j, job.department));
  return [...same, ...others.filter((j) => !same.includes(j))].slice(0, count);
}

/** An open job as the public API returns it. */
export const toPublicJob = (job: JobOpening): PublicJob => ({
  slug: job.slug,
  title: job.title,
  department: job.department,
  location: job.location,
  type: jobTypeLabel(job),
  workMode: workModeLabel(job),
  salary: salaryLabel(job),
  postedAt: job.postedAt.toISOString(),
  closesAt: job.closesAt,
  description: job.summary,
  responsibilities: job.responsibilities,
  requirements: job.requirements,
  niceToHave: job.niceToHave,
  benefits: job.benefits,
  url: jobUrl(job.slug),
});

const schemaEmploymentTypes: Record<EmploymentType, string> = {
  "full-time": "FULL_TIME",
  "part-time": "PART_TIME",
  contract: "CONTRACTOR",
  internship: "INTERN",
};

/** schema.org JobPosting for a job's page (Google's job listings read it), as a string safe inside a <script> tag. */
export function jobPostingJsonLd(job: JobOpening): string {
  const lists = jobLists
    .filter((list) => job[list.key].length)
    .map((list) => `<h3>${escapeHtml(list.title)}</h3><ul>${job[list.key].map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`);
  const remote = job.workMode === "remote";
  const country = countryOf(job.location);
  const { salaryMin: min, salaryMax: max } = job;
  const data = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: `<p>${escapeHtml(job.summary)}</p>${lists.join("")}`,
    datePosted: job.postedAt.toISOString(),
    validThrough: job.closesAt ? `${job.closesAt}T23:59:59Z` : undefined,
    employmentType: schemaEmploymentTypes[job.employmentType],
    url: jobUrl(job.slug),
    directApply: true,
    hiringOrganization: { "@type": "Organization", name: "Wispa Digital", sameAs: siteUrl },
    baseSalary:
      min === null && max === null
        ? undefined
        : {
            "@type": "MonetaryAmount",
            currency: job.salaryCurrency,
            value: { "@type": "QuantitativeValue", ...(min === max ? { value: min } : { minValue: min ?? undefined, maxValue: max ?? undefined }), unitText: job.salaryPeriod.toUpperCase() },
          },
    ...(remote
      ? { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { "@type": "Country", name: country ? new Intl.DisplayNames("en", { type: "region" }).of(country) : job.location } }
      : { jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: job.location, addressCountry: country } } }),
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
