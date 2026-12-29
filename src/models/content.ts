import { readCaseSections } from "@/lib/case-sections";
import { DEPARTMENTS_TABLE, JOB_SCREENING_TABLE } from "@/models/hiring";
import type { EmploymentType, ServiceIcon, TechnologyCategory, WorkMode } from "@/types/config";
import type { DepartmentColor, JobStatus, SalaryCurrency, SalaryPeriod } from "@/types/models/hiring";
import type {
  BlogPost,
  BlogPostRow,
  CaseStudy,
  CaseStudyRow,
  JobOpening,
  JobOpeningRow,
  Service,
  ServiceRow,
  TeamMember,
  TeamMemberRow,
  Technology,
  TechnologyRow,
  Testimonial,
  TestimonialRow,
} from "@/types/models/content";

/*
 * Content tables: the table name constants and mappers from DB rows
 * (snake_case, as pg returns them) to the camelCase types the app uses.
 */

export const SERVICES_TABLE = "services";
export const CASE_STUDIES_TABLE = "case_studies";
export const TEAM_MEMBERS_TABLE = "team_members";
export const BLOG_POSTS_TABLE = "blog_posts";
export const TESTIMONIALS_TABLE = "testimonials";
export const TECHNOLOGIES_TABLE = "technologies";
export const JOB_OPENINGS_TABLE = "job_openings";

// --- Services ----------------------------------------------------------------

export const toService = (row: ServiceRow): Service => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  icon: row.icon as ServiceIcon,
  shortDescription: row.short_description,
  body: row.body,
  deliverables: row.deliverables,
  cover: row.cover,
  headline: row.headline,
  intro: row.intro,
  items: row.items,
  related: row.related,
  isSpeciality: row.is_speciality,
  seoTitle: row.seo_title,
  seoDescription: row.seo_description,
  sortOrder: row.sort_order,
  isPublished: row.is_published,
  updatedAt: row.updated_at,
});

// --- Case studies ------------------------------------------------------------

export const toCaseStudy = (row: CaseStudyRow): CaseStudy => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  clientName: row.client_name,
  summary: row.summary,
  engagement: row.engagement,
  art: row.art,
  scope: row.scope,
  cover: row.cover,
  challenge: row.challenge,
  solution: row.solution,
  results: row.results,
  metrics: row.metrics,
  gallery: row.gallery,
  tags: row.tags,
  year: row.year,
  projectUrl: row.project_url,
  isFeatured: row.is_featured,
  sortOrder: row.sort_order,
  isPublished: row.is_published,
  seoTitle: row.seo_title,
  seoDescription: row.seo_description,
  // Defaults keep the page rendering if this code runs before the case-study-template migration.
  heroVideo: row.hero_video ?? null,
  heroFigure: row.hero_figure ?? null,
  heroCaption: row.hero_caption ?? null,
  ctaLabel: row.cta_label ?? null,
  facts: row.facts ?? [],
  sections: readCaseSections(row.sections),
  updatedAt: row.updated_at,
});

// --- Team --------------------------------------------------------------------

export const toTeamMember = (row: TeamMemberRow): TeamMember => ({
  id: row.id,
  name: row.name,
  role: row.role,
  photo: row.photo,
  bio: row.bio,
  linkedinUrl: row.linkedin_url,
  sortOrder: row.sort_order,
  isPublished: row.is_published,
});

// --- Blog --------------------------------------------------------------------

export const toBlogPost = (row: BlogPostRow): BlogPost => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  excerpt: row.excerpt,
  cover: row.cover,
  body: row.body,
  authorId: row.author_id,
  author: row.author_name ? { name: row.author_name, role: row.author_role ?? null, photo: row.author_photo ?? null } : null,
  tags: row.tags,
  status: row.status,
  publishedAt: row.published_at,
  readingMinutes: row.reading_minutes,
  seoTitle: row.seo_title,
  seoDescription: row.seo_description,
  updatedAt: row.updated_at,
});

/** Draft, scheduled (published in the future) or live. */
export function postState(post: Pick<BlogPost, "status" | "publishedAt">, now = new Date()): "draft" | "scheduled" | "published" {
  if (post.status === "draft") return "draft";
  return post.publishedAt && post.publishedAt > now ? "scheduled" : "published";
}

// --- Testimonials ------------------------------------------------------------

export const toTestimonial = (row: TestimonialRow): Testimonial => ({
  id: row.id,
  quote: row.quote,
  authorName: row.author_name,
  authorRole: row.author_role,
  company: row.company,
  avatar: row.avatar,
  caseStudyId: row.case_study_id,
  sortOrder: row.sort_order,
  isPublished: row.is_published,
});

// --- Technologies ------------------------------------------------------------

export const toTechnology = (row: TechnologyRow): Technology => ({
  id: row.id,
  name: row.name,
  category: row.category as TechnologyCategory,
  logo: row.logo,
  description: row.description,
  sortOrder: row.sort_order,
  isPublished: row.is_published,
});

// --- Job openings ------------------------------------------------------------

/** A job's columns with its department's name and colour. Use with JOB_FROM (`j` is the job, `d` its department). */
export const JOB_COLUMNS = `j.id, j.slug, j.title, j.department_id, d.name as department, d.color as department_color, j.location,
  j.employment_type, j.work_mode, j.salary_range, j.salary_min, j.salary_max, j.salary_currency, j.salary_period, j.positions_count, j.summary, j.body,
  j.requirements, j.responsibilities, j.nice_to_have, j.benefits, j.closes_at::text as closes_at, j.status,
  j.published_at, j.closed_at, j.sort_order, j.created_at, j.updated_at, j.screening_questions,
  coalesce((select s.enabled from ${JOB_SCREENING_TABLE} s where s.job_id = j.id), false) as screening_enabled`;

export const JOB_FROM = `${JOB_OPENINGS_TABLE} j join ${DEPARTMENTS_TABLE} d on d.id = j.department_id`;

/** A job the Careers page lists and that takes applications: open, and its deadline not yet passed. */
export const PUBLIC_JOB_SQL = "j.status = 'open' and (j.closes_at is null or j.closes_at >= current_date)";

export const toJobOpening = (row: JobOpeningRow): JobOpening => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  departmentId: row.department_id,
  department: row.department,
  departmentColor: row.department_color as DepartmentColor,
  location: row.location,
  employmentType: row.employment_type as EmploymentType,
  workMode: row.work_mode as WorkMode,
  salaryRange: row.salary_range,
  salaryMin: row.salary_min,
  salaryMax: row.salary_max,
  salaryCurrency: row.salary_currency as SalaryCurrency,
  salaryPeriod: row.salary_period as SalaryPeriod,
  positionsCount: row.positions_count,
  screeningQuestions: row.screening_questions ?? [],
  screeningEnabled: row.screening_enabled ?? false,
  summary: row.summary,
  requirements: row.requirements ?? [],
  responsibilities: row.responsibilities ?? [],
  niceToHave: row.nice_to_have ?? [],
  benefits: row.benefits ?? [],
  body: row.body,
  closesAt: row.closes_at,
  status: row.status as JobStatus,
  isOpen: row.status === "open",
  publishedAt: row.published_at,
  closedAt: row.closed_at,
  sortOrder: row.sort_order,
  applicationCount: row.application_count ?? 0,
  newApplicationCount: row.new_application_count ?? 0,
  hiredCount: row.hired_count ?? 0,
  position: row.position ?? row.sort_order,
  postedAt: row.published_at ?? row.created_at,
  updatedAt: row.updated_at,
});
