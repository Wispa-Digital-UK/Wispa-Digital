import type { Permission } from "@/types/auth";
import type { MediaKind } from "@/types/config";
import type { BlogPost, CaseStudy, JobOpening, OrderedTable, Service } from "@/types/models/content";
import type { ApplicationStatus, EnquiryStatus } from "@/types/models/inbox";
import type { ActivityAction } from "@/types/models/system";

export interface ActivityInput {
  action: ActivityAction;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}

export interface DashboardCounts {
  newEnquiries: number;
  newApplications: number;
  publishedPosts: number;
  scheduledPosts: number;
  draftPosts: number;
  publishedCaseStudies: number;
  publishedServices: number;
  openJobs: number;
  mediaFiles: number;
}

/** Daily counts for the dashboard's charts, oldest day first. */
export interface DashboardTrends {
  /** ISO dates (YYYY-MM-DD), one per day, ending today. */
  days: string[];
  enquiries: number[];
  applications: number[];
  posts: number[];
  edits: number[];
}

/** Shared by the list helpers: which permission the table needs (content:write unless set). */
interface TableAccess {
  permission?: Permission;
}

export interface MoveOptions extends TableAccess {
  table: OrderedTable;
  entityType: string;
  labelColumn: string;
  /** Extra column that partitions ordering, e.g. technologies by category. */
  scopeColumn?: string;
}

export interface FlagOptions extends TableAccess {
  table: OrderedTable;
  entityType: string;
  labelColumn: string;
  column: "is_published" | "is_open" | "is_featured";
}

export interface DeleteOptions extends TableAccess {
  table: OrderedTable | "blog_posts";
  entityType: string;
  labelColumn: string;
  hasSlug: boolean;
}

export interface DeletedItem {
  label: string;
  slug: string | null;
}

/** An admin list query: the 1-based page plus optional filters. */
export interface PageQuery {
  page: number;
}

export interface ActivityQuery extends PageQuery {
  entityType?: string;
}

export interface ApplicationQuery extends PageQuery {
  status?: ApplicationStatus;
  jobId?: string;
}

/** Applications per hiring stage, plus the total. */
export type ApplicationCounts = Record<ApplicationStatus | "all", number>;

/** A contact-form enquiry as the public form sends it, after validation. */
export interface NewEnquiry {
  name: string;
  email: string;
  company: string | null;
  website: string | null;
  needs: string[];
  timing: string | null;
  message: string;
}

/** A job application as the Careers form sends it, after validation. */
export interface NewApplication {
  jobId: string | null;
  name: string;
  email: string;
  phone: string | null;
  portfolioUrl: string | null;
  coverLetter: string | null;
  cvPath: string;
  cvFilename: string;
}

/** Who sent a public form, for rate limiting; the IP is stored hashed. */
export interface EnquirySender {
  ipHash: string;
  userAgent: string | null;
}

export interface EnquiryQuery extends PageQuery {
  status?: EnquiryStatus;
}

export interface MediaQuery extends PageQuery {
  search?: string;
  kind?: MediaKind;
}

export interface DeleteMediaOptions {
  /** Delete even when the file is still used by content. */
  force?: boolean;
}

export interface PublishedPostsQuery {
  tag?: string;
  limit?: number;
}

export interface PublishedCaseStudiesQuery {
  featuredOnly?: boolean;
}

export interface PublishedTestimonialsQuery {
  caseStudyId?: string;
}

/** A record as a choice in an admin select, e.g. a job or an author. */
export interface EntityOption {
  id: string;
  label: string;
}

/** A save that may have changed the slug; the old one is returned so its page can be revalidated. */
export type SavedWithSlug<K extends string, T> = { [P in K]: T } & { previousSlug: string };

export type SavedPost = SavedWithSlug<"post", BlogPost>;

export type SavedJob = SavedWithSlug<"job", JobOpening>;

export type SavedCaseStudy = SavedWithSlug<"caseStudy", CaseStudy>;

export type SavedService = SavedWithSlug<"service", Service>;

export interface SignedUpload {
  signedUrl: string;
  path: string;
}

/** One WebP size made from an upload, ready to store. */
export interface EncodedVariant {
  width: number;
  height: number;
  data: Buffer;
}

export interface OptimisedImage {
  variants: EncodedVariant[];
  /** null when the image has transparency: a blurred backdrop would show through it. */
  blur: string | null;
}

/** An open job as /api/jobs returns it. */
export interface PublicJob {
  slug: string;
  title: string;
  department: string;
  location: string;
  /** "Full-time", "Contract"… */
  type: string;
  /** "Remote", "Hybrid" or "On-site". */
  workMode: string;
  salary: string | null;
  /** ISO 8601 */
  postedAt: string;
  /** yyyy-mm-dd, or null when the role stays open until filled. */
  closesAt: string | null;
  /** The one-line summary its card shows. */
  description: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  benefits: string[];
  url: string;
}
