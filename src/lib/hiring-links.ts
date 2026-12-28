import { listHref } from "@/lib/url";
import type { ApplicantFilters, JobFilters } from "@/types/hiring";
import type { FilteredQuery } from "@/types/screening";
import type { InterviewFiltersInput } from "@/types/validations";

/** The Hiring section's pages. The old /admin/careers, /admin/applications and /admin/hiring-pipeline redirect here. */
export const hiringPaths = {
  overview: "/admin/hiring",
  jobs: "/admin/hiring/jobs",
  newJob: "/admin/hiring/jobs/new",
  applicants: "/admin/hiring/applicants",
  filtered: "/admin/hiring/filtered",
  pipeline: "/admin/hiring/pipeline",
  shortlisted: "/admin/hiring/shortlisted",
  interviews: "/admin/hiring/interviews",
  selected: "/admin/hiring/selected",
  rejected: "/admin/hiring/rejected",
  documents: "/admin/hiring/documents",
  settings: "/admin/hiring/settings",
} as const;

export const jobEditHref = (id: string) => `${hiringPaths.jobs}/${id}`;

/** The job list, filtered. */
export const jobsHref = (filters: JobFilters = {}) => listHref(hiringPaths.jobs, { ...filters });

/** The applicant list, optionally filtered and with one applicant's drawer open. */
export const applicantsHref = (query: ApplicantFilters & { open?: string; page?: number } = {}) => listHref(hiringPaths.applicants, { ...query });

/** Filtered Candidates, on one of its tabs and with its filters. */
export const filteredHref = (query: FilteredQuery = {}) => listHref(hiringPaths.filtered, { ...query, view: query.view === "recommended" ? undefined : query.view });

/** A candidate's full profile. */
export const applicantHref = (id: string) => `${hiringPaths.applicants}/${id}`;

/** The pipeline board, filtered. */
export const pipelineHref = (query: ApplicantFilters & { open?: string } = {}) => listHref(hiringPaths.pipeline, { ...query });

/** A workspace (shortlisted, selected, rejected) with its filters. */
export const workspaceHref = (path: string, query: ApplicantFilters & { open?: string; page?: number } = {}) => listHref(path, { ...query });

export const interviewHref = (id: string) => `${hiringPaths.interviews}/${id}`;

/** The Interviews workspace with its tab, layout and filters. */
export const interviewsHref = (query: Partial<InterviewFiltersInput> = {}) =>
  listHref(hiringPaths.interviews, { ...query, view: query.view === "upcoming" ? undefined : query.view, layout: query.layout === "list" ? undefined : query.layout });

/** The documents manager at a folder, searching or not. */
export const documentsHref = (query: { folder?: string; q?: string; tag?: string; layout?: "grid" | "list" } = {}) =>
  listHref(hiringPaths.documents, { ...query, layout: query.layout === "grid" ? undefined : query.layout });

/** The scheduling wizard for one candidate. */
export const scheduleInterviewHref = (applicationId: string) => `${hiringPaths.interviews}/new?application=${applicationId}`;

/** Booking several candidates at once, one time each. */
export const bulkInterviewHref = `${hiringPaths.interviews}/several`;

/** The wizard with no candidate yet: it asks who first. */
export const newInterviewHref = `${hiringPaths.interviews}/new`;
