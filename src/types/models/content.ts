import type {
  CASE_STUDIES_TABLE,
  JOB_OPENINGS_TABLE,
  SERVICES_TABLE,
  TEAM_MEMBERS_TABLE,
  TECHNOLOGIES_TABLE,
  TESTIMONIALS_TABLE,
} from "@/models/content";
import type { CaseVisual, EmploymentType, ServiceIcon, TechnologyCategory, WorkMode } from "@/types/config";
import type { CaseSection } from "@/types/case-sections";
import type { ImageRef, Metric, RichTextDoc, VideoRef } from "@/types/content";
import type { DepartmentColor, JobStatus, SalaryCurrency, SalaryPeriod } from "@/types/models/hiring";

/** Tables that support manual ordering and a published flag. */
export type OrderedTable =
  | typeof SERVICES_TABLE
  | typeof CASE_STUDIES_TABLE
  | typeof TEAM_MEMBERS_TABLE
  | typeof TESTIMONIALS_TABLE
  | typeof TECHNOLOGIES_TABLE
  | typeof JOB_OPENINGS_TABLE;

// --- Services ----------------------------------------------------------------

/** One line of a service page's "What's included" list. */
export interface ServiceItem {
  title: string;
  text: string;
}

export interface ServiceRow {
  id: string;
  slug: string;
  title: string;
  icon: string;
  short_description: string;
  body: RichTextDoc;
  deliverables: string[];
  cover: ImageRef | null;
  headline: string;
  intro: string;
  items: ServiceItem[];
  related: string[];
  is_speciality: boolean;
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
  /** Hero headline; words in *asterisks* take the accent colour. */
  headline: string;
  /** Hero lead. */
  intro: string;
  items: ServiceItem[];
  /** Slugs of the services this one is usually planned with. */
  related: string[];
  isSpeciality: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  sortOrder: number;
  isPublished: boolean;
  updatedAt: Date;
}

// --- Case studies ------------------------------------------------------------

export interface CaseStudyRow {
  id: string;
  slug: string;
  title: string;
  client_name: string;
  summary: string;
  engagement: string | null;
  art: CaseVisual | null;
  scope: string[];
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
  hero_video: VideoRef | null;
  hero_figure: string | null;
  hero_caption: string | null;
  cta_label: string | null;
  facts: CaseFact[];
  /** Validated on write, but read through readCaseSections in case a chapter type has changed since. */
  sections: unknown;
  created_at: Date;
  updated_at: Date;
}

/** A line in the facts beside the hero film, e.g. "Sector" / "Commercial fit-out, UK". */
export interface CaseFact {
  label: string;
  value: string;
}

export interface CaseStudy {
  id: string;
  slug: string;
  title: string;
  clientName: string;
  summary: string;
  /** The kind of engagement, e.g. "Ongoing partnership". */
  engagement: string | null;
  /** An animated visual for the card; the cover image is used when unset. */
  art: CaseVisual | null;
  /** The scope of work, listed under "What we worked on". */
  scope: string[];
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
  /** The film in the hero, beside the facts; the cover image (or the animated visual) is used without one. */
  heroVideo: VideoRef | null;
  /** The figure label above the hero caption, e.g. "Fig. 01 — Homepage". */
  heroFigure: string | null;
  heroCaption: string | null;
  /** The case study's call to action, e.g. "Discuss a website redesign"; "Start a project" when unset. */
  ctaLabel: string | null;
  facts: CaseFact[];
  /** The page's chapters, in order. */
  sections: CaseSection[];
  updatedAt: Date;
}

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

// --- Job openings ------------------------------------------------------------

export interface JobOpeningRow {
  id: string;
  slug: string;
  title: string;
  department_id: string;
  /** The department's name and colour, joined in (JOB_COLUMNS). */
  department: string;
  department_color: string;
  location: string;
  employment_type: string;
  work_mode: string;
  salary_range: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  salary_period: string;
  positions_count: number;
  screening_questions: string[];
  screening_enabled: boolean;
  summary: string;
  requirements: string[];
  responsibilities: string[];
  nice_to_have: string[];
  benefits: string[];
  body: RichTextDoc;
  closes_at: string | null;
  status: string;
  published_at: Date | null;
  closed_at: Date | null;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
  application_count?: number;
  new_application_count?: number;
  hired_count?: number;
  position?: number;
}

export interface JobOpening {
  id: string;
  slug: string;
  title: string;
  departmentId: string;
  department: string;
  departmentColor: DepartmentColor;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  /** The pay as typed for the site, e.g. "£55k–£70k + bonus". Shown instead of the range below when filled in. */
  salaryRange: string | null;
  /** Whole amounts, in the currency and for the period below. */
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: SalaryCurrency;
  salaryPeriod: SalaryPeriod;
  positionsCount: number;
  /** Asked on the job's application form. */
  screeningQuestions: string[];
  /** Its CVs are compared with HR's criteria, so its form says so. */
  screeningEnabled: boolean;
  summary: string;
  requirements: string[];
  responsibilities: string[];
  niceToHave: string[];
  benefits: string[];
  body: RichTextDoc;
  /** The application deadline, yyyy-mm-dd. */
  closesAt: string | null;
  status: JobStatus;
  /** Open: listed on the Careers page (unless its deadline has passed) and taking applications. */
  isOpen: boolean;
  publishedAt: Date | null;
  closedAt: Date | null;
  sortOrder: number;
  applicationCount: number;
  newApplicationCount: number;
  hiredCount: number;
  /** Its place in the whole list (0-based), for moving it up or down. */
  position: number;
  /** When it was first published, or created for a job never published. */
  postedAt: Date;
  updatedAt: Date;
}
