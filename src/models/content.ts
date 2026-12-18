import { readCaseSections } from "@/lib/case-sections";
import type { EmploymentType, ServiceIcon, TechnologyCategory, WorkMode } from "@/types/config";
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

export const toJobOpening = (row: JobOpeningRow): JobOpening => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  department: row.department,
  location: row.location,
  employmentType: row.employment_type as EmploymentType,
  workMode: row.work_mode as WorkMode,
  salaryRange: row.salary_range,
  summary: row.summary,
  requirements: row.requirements ?? [],
  responsibilities: row.responsibilities ?? [],
  niceToHave: row.nice_to_have ?? [],
  benefits: row.benefits ?? [],
  body: row.body,
  closesAt: row.closes_at,
  isOpen: row.is_open,
  sortOrder: row.sort_order,
  applicationCount: row.application_count ?? 0,
  postedAt: row.created_at,
  updatedAt: row.updated_at,
});
