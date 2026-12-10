import type {
  CASE_STUDIES_TABLE,
  JOB_OPENINGS_TABLE,
  SERVICES_TABLE,
  TEAM_MEMBERS_TABLE,
  TECHNOLOGIES_TABLE,
  TESTIMONIALS_TABLE,
} from "@/models/content";
import type { EmploymentType, ServiceIcon, TechnologyCategory, WorkMode } from "@/types/config";
import type { ImageRef, Metric, RichTextDoc } from "@/types/content";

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
  department: string;
  location: string;
  employment_type: string;
  work_mode: string;
  salary_range: string | null;
  summary: string;
  requirements: string[];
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
  requirements: string[];
  body: RichTextDoc;
  /** yyyy-mm-dd */
  closesAt: string | null;
  isOpen: boolean;
  sortOrder: number;
  applicationCount: number;
}
