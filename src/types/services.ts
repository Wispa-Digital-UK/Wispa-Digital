import type { Permission, PermissionModule } from "@/types/auth";
import type { AdminIcon, MediaKind } from "@/types/config";
import type { BlogPost, CaseStudy, JobOpening, OrderedTable, Service } from "@/types/models/content";
import type { ClientStatus, Lead, LeadPriority, LeadSource, LeadStage } from "@/types/models/crm";
import type { ApplicationStatus, Enquiry, EnquiryStatus, RecordNote } from "@/types/models/inbox";
import type { ActivityAction, ActivityEntry, AdminNotification, NotificationType } from "@/types/models/system";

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

/** Shared by the list helpers: whose permissions the table needs (content unless set). */
interface TableAccess {
  module?: PermissionModule;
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

export interface ActivityFilters {
  entityType?: string;
  action?: string;
  actorEmail?: string;
  /** yyyy-mm-dd, inclusive. */
  from?: string;
  to?: string;
  search?: string;
}

export interface ActivityQuery extends PageQuery, ActivityFilters {}

/** The values the activity log's filters offer. */
export interface ActivityFilterOptions {
  entityTypes: string[];
  actions: string[];
  actors: string[];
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

export interface EnquiryFilters {
  status?: EnquiryStatus;
  /** "me", "none", or unset for everyone. */
  assignee?: "me" | "none";
  search?: string;
}

export interface EnquiryQuery extends PageQuery, EnquiryFilters {}

/** Enquiries per status, plus "all" (everything but spam). */
export type EnquiryCounts = Record<EnquiryStatus | "all", number>;

export interface EnquiryDetail {
  enquiry: Enquiry;
  notes: RecordNote[];
  activity: ActivityEntry[];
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

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** A sent invite: the link to pass on, and whether it was emailed. */
export interface InviteResult {
  userId: string;
  email: string;
  link: string;
  emailed: boolean;
}

/** Who an invite link is for, as the invite page shows it. */
export interface InviteDetails {
  name: string;
  email: string;
  expired: boolean;
}

export interface NotificationInput {
  type: NotificationType;
  title: string;
  message?: string;
  /** An admin path, e.g. /admin/enquiries/<id>. */
  link?: string;
}

/** Who gets a notification: everyone whose role has a permission, or named people. Never `except`. */
export type NotificationRecipients = ({ permission: Permission } | { userIds: string[] }) & { except?: string };

export interface NotificationQuery extends PageQuery {
  unread?: boolean;
}

export interface NotificationFeed {
  items: AdminNotification[];
  unread: number;
}

export interface LeadFilters {
  search?: string;
  /** "me", "none" or a user id. */
  assignee?: string;
  source?: LeadSource;
  priority?: LeadPriority;
  stage?: LeadStage;
  /** yyyy-mm-dd, inclusive: when the lead was added. */
  from?: string;
  to?: string;
}

export interface LeadListQuery extends PageQuery, LeadFilters {}

/** The pipeline board: the first cards of each stage, and each stage's full count and value. */
export interface LeadBoard {
  columns: Record<LeadStage, Lead[]>;
  counts: Record<LeadStage, number>;
  values: Record<LeadStage, number>;
  total: number;
}

/** One quick change to a lead from the board or its drawer. */
export type LeadChange =
  | { field: "stage"; value: LeadStage }
  | { field: "priority"; value: LeadPriority }
  | { field: "assignedTo"; value: string | null }
  | { field: "nextFollowUp"; value: Date | null };

export interface LeadDetail {
  lead: Lead;
  notes: RecordNote[];
  activity: ActivityEntry[];
}

/** Sales numbers for the dashboard. Values are pounds. */
export interface LeadStats {
  open: number;
  pipelineValue: number;
  /** Leads still in the New stage. */
  fresh: number;
  wonThisMonth: number;
  wonValue: number;
  /** Open leads whose follow-up is today or overdue. */
  followUpsDue: number;
  /** Open leads assigned to the actor. */
  mine: number;
}

export interface ClientFilters {
  search?: string;
  status?: ClientStatus;
}

export interface ClientQuery extends PageQuery, ClientFilters {}

/** What is waiting in each section, for the sidebar's badges. */
export interface NavCounts {
  enquiries: number;
  applications: number;
  leads: number;
}

/** One record found by the top bar's search. */
export interface SearchResult {
  label: string;
  detail: string;
  href: string;
  group: string;
  icon: AdminIcon;
}

/** A kind of record the top bar's search looks through. */
export interface SearchSource {
  permission: Permission;
  group: string;
  icon: AdminIcon;
  /** Selects id, label and detail, with the search term as $1. */
  sql: string;
  href: (id: string, label: string) => string;
}

/** One column of a CSV export. */
export interface CsvColumn<T> {
  label: string;
  value: (row: T) => string | number | null | undefined;
}
