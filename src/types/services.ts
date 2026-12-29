import type { Permission, PermissionModule } from "@/types/auth";
import type { AdminIcon, MediaKind } from "@/types/config";
import type { BlogPost, CaseStudy, JobOpening, OrderedTable, Service } from "@/types/models/content";
import type { Invoice, InvoiceState, Payment, Proposal, ProposalState } from "@/types/models/billing";
import type { Client, ClientContact, ClientStatus, Lead, LeadPriority, LeadSource, LeadStage } from "@/types/models/crm";
import type { ApplicationStatus, Enquiry, EnquiryAttachment, EnquirySource, EnquiryStatus, RecordNote } from "@/types/models/inbox";
import type { EmailLog } from "@/types/models/email";
import type { ScreeningAnswer } from "@/types/models/hiring";
import type { ActivityAction, ActivityEntry, AdminNotification, NotificationType } from "@/types/models/system";
import type { ProposalFormDefaults } from "@/types/forms";
import type { PortalPermission } from "@/types/models/projects";

/** Who an activity entry is by: staff (the default) or a client. */
export interface ActivityActor {
  userId: string | null;
  email: string;
  type?: "staff" | "client";
}

export interface ActivityInput {
  action: ActivityAction;
  entityType: string;
  entityId?: string | null;
  /** The project it happened on, so the project's Audit tab lists it. */
  projectId?: string | null;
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

/** The dashboard's "Today's priorities" counts that it doesn't already read for its cards. */
export interface PriorityCounts {
  /** Projects with a conversation whose newest message is from the client. */
  awaitingReply: number;
  changesRequested: number;
  awaitingApproval: number;
  projectsOverdue: number;
  /** Open projects due in the next week. */
  projectsDue: number;
  /** Older conversations without a project where the client wrote last. */
  unassignedReplies: number;
  /** Team member requests waiting for a decision, and the client of the oldest one. */
  teamRequests: number;
  teamRequestClient: string | null;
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
  column: "is_published" | "is_featured";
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
  source: EnquirySource;
  attachments: NewEnquiryAttachment[];
  /** Quote requests only: the rough budget. */
  budget?: string | null;
}

/** One sign that an enquiry is a sales pitch rather than someone asking for work. */
export interface OutreachRule {
  /** Shown to the team, e.g. "Introduces a freelancer or agency". */
  label: string;
  pattern: RegExp;
  weight: number;
}

/** What the screen made of an enquiry: a pitch or not, and the signs it found. */
export interface EnquiryScreen {
  outreach: boolean;
  signs: string[];
}

/** What intake did with an enquiry, so the caller knows whether to answer it. */
export interface ReceivedEnquiry {
  id: string;
  reference: string;
  createdAt: Date;
  outreach: boolean;
}

/** An attachment as the form sends it: where its upload ticket put it, and its name. */
export interface NewEnquiryAttachment {
  path: string;
  filename: string;
}

/** A job application as the Careers form sends it, after validation. */
export interface NewApplication {
  jobId: string | null;
  name: string;
  email: string;
  phone: string | null;
  portfolioUrl: string | null;
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  coverLetter: string | null;
  cvPath: string;
  cvFilename: string;
  /** To the job's own questions, checked against what it asks now. */
  answers: ScreeningAnswer[];
  /** They were told their CV may be compared with the job automatically; without that it never is. */
  screeningNotice: boolean;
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
  attachments: EnquiryAttachment[];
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
/** An interview's start, as HR picked it and as a moment. */
export interface CalInterviewTime {
  day: string;
  time: string;
  timeZone: string;
  duration: number;
  startsAt: Date;
}

export interface EntityOption {
  id: string;
  label: string;
}

/** A save that may have changed the slug; the old one is returned so its page can be revalidated. */
export type SavedWithSlug<K extends string, T> = { [P in K]: T } & { previousSlug: string };

export type SavedPost = SavedWithSlug<"post", BlogPost>;

export type SavedJob = SavedWithSlug<"job", JobOpening> & {
  /** Something visitors can see on the site changed. */
  publicChanged: boolean;
};

export type SavedCaseStudy = SavedWithSlug<"caseStudy", CaseStudy>;

export type SavedService = SavedWithSlug<"service", Service>;

export interface SignedUpload {
  signedUrl: string;
  path: string;
}

/** A file once it has uploaded: where its ticket put it, and the name it had. */
export interface UploadedFile {
  path: string;
  filename: string;
}

/** What one kind of upload accepts. The private bucket enforces the same types. */
export interface UploadRules {
  types: readonly string[];
  maxBytes: number;
  /** The accepted types in words, for messages: "PDFs, Office files, images, text or a zip". */
  kinds: string;
}

/** Storage's answer when it refuses a file. */
export interface StorageRefusal {
  statusCode?: string | number;
  error?: string;
  message?: string;
}

export interface StoredObjectInfo {
  mimeType: string;
  size: number;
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

/** What a project's progress digest says: client-safe facts only. */
export interface ProgressDigest {
  projectId: string;
  projectName: string;
  statusLabel: string;
  progress: number;
  /** yyyy-mm-dd. */
  dueDate: string | null;
  /** Milestones finished in the last two weeks, with what each covered. */
  done: { title: string; description: string | null }[];
  next: { title: string; dueDate: string | null } | null;
  /** Deliverables shared with the client and waiting for their review. */
  awaitingYou: string[];
  meetings: { title: string; startsAt: Date }[];
}

/** A digest ready to send: who it would go to (null when the project has nobody with an email) and the email itself. */
export interface DigestPreview {
  to: { name: string; email: string } | null;
  subject: string;
  text: string;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Where the recipient's answer goes, e.g. the teammate who wrote. */
  replyTo?: string;
}

/** An email to the team inbox: what happened, the key facts, an optional note from the client and where to look. */
export interface TeamAlert {
  subject: string;
  heading: string;
  preheader: string;
  facts: [string, string][];
  message?: string | null;
  link: string;
  linkLabel: string;
  /** Answers go to this address, e.g. the client who booked. */
  replyTo?: string | null;
}

/** A message from the team in a project conversation, as the client's email tells it. */
export interface MessageNotice {
  subject: string;
  projectName: string | null;
  authorName: string;
  /** The message itself, shortened. */
  excerpt: string;
  threadId: string;
}

/** What the team decided about someone the client asked to add to their portal. */
export interface TeamRequestNotice {
  personName: string;
  personEmail: string;
  approved: boolean;
  reason: string | null;
}

/** A conversation whose turn to email one side was just claimed. */
export interface ThreadEmailRow {
  subject: string;
  client_id: string;
  project_id: string | null;
  project_name: string | null;
  /** True when this message is the one to email about. */
  due: boolean;
}

/** A decided team member request and who asked for it. */
export interface TeamRequestEmailRow {
  client_id: string;
  name: string;
  email: string;
  status: string;
  reason: string | null;
  asker_name: string;
  asker_email: string;
}

/** A hand-added meeting on a shown project, for its email. */
export interface MeetingEmailRow {
  title: string;
  starts_at: Date;
  ends_at: Date;
  meeting_url: string | null;
  project_id: string;
  project_name: string;
  attendee_name: string | null;
  attendee_email: string | null;
}

/** A meeting the team added, moved, called off or is about to have, for the client's email. */
export interface MeetingNotice {
  change: "booked" | "moved" | "cancelled" | "reminder";
  title: string;
  projectName: string;
  startsAt: Date | string;
  endsAt: Date | string;
  meetingUrl: string | null;
}

/** The buttons under a candidate email: the interview's link, and the page where they confirm or ask to move it. */
export interface CandidateEmailLinks {
  join?: string | null;
  respond?: string | null;
}

/** Who client emails about a project go to: the main contact, or the client's own email. */
export interface ProjectRecipientRow {
  name: string;
  email: string | null;
  client_id: string;
  project_name: string;
}

/** A deliverable the client can now download and review. */
export interface DeliverableNotice {
  title: string;
  projectName: string;
  needsReview: boolean;
}

/** What Resend said: its id for the email, or why it wasn't sent. */
export interface EmailSendResult {
  ok: boolean;
  id: string | null;
  error: string | null;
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
  /** An admin path, e.g. /admin/enquiries/<id>, or a portal path for a client's notification. */
  link?: string;
}

/** Whose notifications to read: staff or a client login. Only the user id matters, and only theirs are touched. */
export interface NotificationOwner {
  userId: string;
}

/** Who gets a notification: everyone whose role has a permission, or named people. Never `except`. */
/** Everyone with a permission (and, with `also`, these people too), or exactly these people; `except` leaves one out. */
export type NotificationRecipients = ({ permission: Permission; also?: string[] } | { userIds: string[] }) & { except?: string };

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
  emails: EmailLog[];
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

/** Everything on a client's page. */
/** Someone being given a portal login. Without permissions they get the default set. */
export interface InvitedPerson {
  name: string;
  email: string;
  jobTitle?: string | null;
  permissions?: PortalPermission[];
}

/** A login made inside a transaction, and its link, to deliver once the transaction commits. */
export interface CreatedLogin {
  login: { userId: string; name: string; email: string; clientName: string };
  token: string;
}

/** Where a one-click project starts from: a client, or a lead that becomes one. */
export type ProjectStart = { clientId: string } | { leadId: string };

export interface ClientDetail {
  client: Client;
  contacts: ClientContact[];
  notes: RecordNote[];
  leads: Lead[];
  activity: ActivityEntry[];
}

/** One choice in the "who is it for" pickers. */
export interface CustomerOption {
  /** "lead:<id>" or "client:<id>". */
  value: string;
  label: string;
}

/** The proposal form's customer picker, in two groups. */
export interface ProposalCustomers {
  leads: CustomerOption[];
  clients: CustomerOption[];
}

export interface ProposalFilters {
  search?: string;
  status?: ProposalState;
  clientId?: string;
  projectId?: string;
}

export interface ProposalQuery extends PageQuery, ProposalFilters {}

export interface ProposalDetail {
  proposal: Proposal;
  activity: ActivityEntry[];
}

/** Proposals at a glance, for the list's header. Values are pounds. */
export interface ProposalStats {
  counts: Record<ProposalState, number>;
  /** Sent or viewed and still in date. */
  openValue: number;
  acceptedValue: number;
}

/** The folders a project's files go in. */
export type ProjectFileKind = "deliverables" | "documents";

/** A project named on a billing page: "New invoice for <project>". */
export interface ProjectLink {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
}

export interface InvoiceFilters {
  search?: string;
  status?: InvoiceState;
  clientId?: string;
  projectId?: string;
}

export interface InvoiceQuery extends PageQuery, InvoiceFilters {}

export interface InvoiceDetail {
  invoice: Invoice;
  payments: Payment[];
  activity: ActivityEntry[];
}

/** Money at a glance, for the dashboard and the invoices header. Values are pounds. */
export interface RevenueStats {
  /** Payments received this calendar month. */
  paidThisMonth: number;
  /** Still owed on sent invoices. */
  outstanding: number;
  overdueCount: number;
  overdueValue: number;
  draftCount: number;
}

/** What happened when a proposal or invoice was sent: emailed, or the link to pass on by hand. */
export interface SendResult {
  link: string;
  emailed: boolean;
  to: string | null;
}

/** Who a proposal or invoice is from, as printed on it. */
export interface BillingSender {
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
}

/** What is waiting in each section, for the sidebar's badges. */
export interface NavCounts {
  enquiries: number;
  applications: number;
  leads: number;
  /** Projects with client messages the staff member hasn't read. */
  messages: number;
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
  /** Selects id, label and detail; `$1` is the term's words as ILIKE patterns, all of which must match. */
  sql: string;
  href: (id: string, label: string) => string;
}

/** One column of a CSV export. */
export interface CsvColumn<T> {
  label: string;
  value: (row: T) => string | number | null | undefined;
}

/** A new proposal started from an enquiry: the enquiry, and the form's starting values. */
export interface ProposalDraft {
  enquiry: Enquiry;
  attachments: EnquiryAttachment[];
  defaults: ProposalFormDefaults;
}

/** A record whose emails are listed, or that a reply is written from. */
export type EmailOwnerKind = "enquiry" | "lead" | "client" | "proposal" | "invoice" | "project";

export interface EmailOwner {
  kind: EmailOwnerKind;
  id: string;
  /** A project's email: the client contact it goes to. */
  contactId?: string;
}

/** A notification fresh enough to announce: shown as a toast on whatever page is open. */
export interface LiveNotice {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  createdAt: string;
}

/** The shell's check for news: a fingerprint that changes when anything arrives, and the newest unread notifications. */
export interface LivePulse {
  version: string;
  /** How many notifications are unread in all, for the tab's title. */
  count: number;
  unread: LiveNotice[];
}
