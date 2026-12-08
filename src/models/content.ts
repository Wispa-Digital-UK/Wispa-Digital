import type { EmploymentType, ServiceIcon, TechnologyCategory, WorkMode } from "@/config/options";
import type { ImageRef, Metric, RichTextDoc } from "@/types/content";

/*
 * Content tables: DB row shapes (snake_case, as pg returns them), the table
 * name constants, and mappers to the camelCase types the app uses.
 */

export const SERVICES_TABLE = "services";
export const CASE_STUDIES_TABLE = "case_studies";
export const TEAM_MEMBERS_TABLE = "team_members";
export const BLOG_POSTS_TABLE = "blog_posts";
export const TESTIMONIALS_TABLE = "testimonials";
export const TECHNOLOGIES_TABLE = "technologies";
export const JOB_OPENINGS_TABLE = "job_openings";

/** Tables that support manual ordering and a published flag. */
export type OrderedTable =
  | typeof SERVICES_TABLE
  | typeof CASE_STUDIES_TABLE
  | typeof TEAM_MEMBERS_TABLE
  | typeof TESTIMONIALS_TABLE
  | typeof TECHNOLOGIES_TABLE
  | typeof JOB_OPENINGS_TABLE;

// --- Services ----------------------------------------------------------------

export interface ServiceRow {
  id: string;
  slug: string;
  title: string;
  icon: string;
  short_description: string;
  body: RichTextDoc;
  deliverables: string[];
  cover: ImageRef | null;
  seo_title: string | null;
  seo_description: string | null;
  sort_order: number;
  is_published: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Service {
  id: string;
  slug: string;
  title: string;
  icon: ServiceIcon;
  shortDescription: string;
  body: RichTextDoc;
  deliverables: string[];
  cover: ImageRef | null;
  seoTitle: string | null;
  seoDescription: string | null;
  sortOrder: number;
  isPublished: boolean;
  updatedAt: Date;
}

export const toService = (row: ServiceRow): Service => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  icon: row.icon as ServiceIcon,
  shortDescription: row.short_description,
  body: row.body,
  deliverables: row.deliverables,
  cover: row.cover,
  seoTitle: row.seo_title,
  seoDescription: row.seo_description,
  sortOrder: row.sort_order,
  isPublished: row.is_published,
  updatedAt: row.updated_at,
});

// --- Case studies ------------------------------------------------------------

export interface CaseStudyRow {
  id: string;
  slug: string;
  title: string;
  client_name: string;
  summary: string;
  cover: ImageRef | null;
  challenge: RichTextDoc;
  solution: RichTextDoc;
  results: RichTextDoc;
  metrics: Metric[];
  gallery: ImageRef[];
  tags: string[];
  year: number | null;
  project_url: string | null;
  is_featured: boolean;
  sort_order: number;
  is_published: boolean;
  seo_title: string | null;
  seo_description: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface CaseStudy {
  id: string;
  slug: string;
  title: string;
  clientName: string;
  summary: string;
  cover: ImageRef | null;
  challenge: RichTextDoc;
  solution: RichTextDoc;
  results: RichTextDoc;
  metrics: Metric[];
  gallery: ImageRef[];
  tags: string[];
  year: number | null;
  projectUrl: string | null;
  isFeatured: boolean;
  sortOrder: number;
  isPublished: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: Date;
}

export const toCaseStudy = (row: CaseStudyRow): CaseStudy => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  clientName: row.client_name,
  summary: row.summary,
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
  updatedAt: row.updated_at,
});

// --- Team --------------------------------------------------------------------

export interface TeamMemberRow {
  id: string;
  name: string;
  role: string;
  photo: ImageRef | null;
  bio: string | null;
  linkedin_url: string | null;
  sort_order: number;
  is_published: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  photo: ImageRef | null;
  bio: string | null;
  linkedinUrl: string | null;
  sortOrder: number;
  isPublished: boolean;
}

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

export type PostStatus = "draft" | "published";

export interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: ImageRef | null;
  body: RichTextDoc;
  author_id: string | null;
  tags: string[];
  status: PostStatus;
  published_at: Date | null;
  reading_minutes: number;
  seo_title: string | null;
  seo_description: string | null;
  created_at: Date;
  updated_at: Date;
  /** Joined from team_members when selected. */
  author_name?: string | null;
  author_role?: string | null;
  author_photo?: ImageRef | null;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: ImageRef | null;
  body: RichTextDoc;
  authorId: string | null;
  author: { name: string; role: string | null; photo: ImageRef | null } | null;
  tags: string[];
  status: PostStatus;
  publishedAt: Date | null;
  readingMinutes: number;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: Date;
}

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

export interface TestimonialRow {
  id: string;
  quote: string;
  author_name: string;
  author_role: string | null;
  company: string | null;
  avatar: ImageRef | null;
  case_study_id: string | null;
  sort_order: number;
  is_published: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Testimonial {
  id: string;
  quote: string;
  authorName: string;
  authorRole: string | null;
  company: string | null;
  avatar: ImageRef | null;
  caseStudyId: string | null;
  sortOrder: number;
  isPublished: boolean;
}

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

export interface TechnologyRow {
  id: string;
  name: string;
  category: string;
  logo: ImageRef | null;
  description: string | null;
  sort_order: number;
  is_published: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Technology {
  id: string;
  name: string;
  category: TechnologyCategory;
  logo: ImageRef | null;
  description: string | null;
  sortOrder: number;
  isPublished: boolean;
}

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

export interface JobOpeningRow {
  id: string;
  slug: string;
  title: string;
  department: string;
  location: string;
  employment_type: string;
  work_mode: string;
  salary_range: string | null;
  summary: string;
  body: RichTextDoc;
  closes_at: string | null;
  is_open: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
  application_count?: number;
}

export interface JobOpening {
  id: string;
  slug: string;
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  salaryRange: string | null;
  summary: string;
  body: RichTextDoc;
  /** yyyy-mm-dd */
  closesAt: string | null;
  isOpen: boolean;
  sortOrder: number;
  applicationCount: number;
}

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
  body: row.body,
  closesAt: row.closes_at,
  isOpen: row.is_open,
  sortOrder: row.sort_order,
  applicationCount: row.application_count ?? 0,
});
