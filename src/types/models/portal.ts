import type { BillingCustomer, BillingTotals, InvoiceState, LineItem, PaymentMethod, ProposalState, ProposalStatus } from "@/types/models/billing";
import type { MeetingStatus } from "@/types/models/projects";
import type { AdminNotification } from "@/types/models/system";

export const PROJECT_STATUSES = ["planning", "active", "on_hold", "completed", "cancelled"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const DELIVERABLE_STATUSES = ["in_progress", "awaiting_approval", "changes_requested", "approved"] as const;
export type DeliverableStatus = (typeof DELIVERABLE_STATUSES)[number];

/** A client's answer to a deliverable that is ready for review. */
export type DeliverableDecision = "approve" | "changes";

export const DOCUMENT_CATEGORIES = ["contract", "brief", "design", "report", "other"] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

/** Who wrote a message: someone at the client, or the team. */
export type MessageAuthorType = "client" | "staff";

/** Invited people haven't set a password yet; suspended people can't sign in. */
export const PORTAL_USER_STATUSES = ["active", "invited", "suspended"] as const;
export type PortalUserStatus = (typeof PORTAL_USER_STATUSES)[number];

/*
 * Rows as portal queries select them. They list only client-safe columns: budget, internal notes and
 * anything about the team are never selected, so they can't reach the page even by mistake.
 */

export interface PortalProjectRow {
  id: string;
  name: string;
  summary: string | null;
  status: ProjectStatus;
  progress: number;
  /** yyyy-mm-dd, selected as text so no time zone shifts the day. */
  start_date: string | null;
  due_date: string | null;
}

export interface PortalDeliverableRow {
  id: string;
  project_id: string;
  project_name: string;
  title: string;
  description: string | null;
  status: DeliverableStatus;
  due_date: string | null;
  file_name: string | null;
  file_size: string | null;
  client_note: string | null;
  submitted_at: Date | null;
  responded_at: Date | null;
}

export interface PortalMilestoneRow {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  completed_at: Date | null;
}

export interface PortalTeamRow {
  name: string;
  role: string;
}

export interface PortalStatsRow {
  active_projects: number;
  unread_messages: number;
  avg_progress: number;
  awaiting_approval: number;
}

export interface PortalDeadlineRow {
  label: string;
  due_date: string;
}

export type PortalEventKind = "deliverable_ready" | "deliverable_approved" | "milestone_done";

export interface PortalEventRow {
  kind: PortalEventKind;
  label: string;
  at: Date;
}

/* What the portal pages receive (dates as ISO strings, money as numbers). */

export interface ClientProject {
  id: string;
  name: string;
  summary: string | null;
  status: ProjectStatus;
  progress: number;
  startDate: string | null;
  dueDate: string | null;
}

export interface ClientDeliverable {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  description: string | null;
  status: DeliverableStatus;
  dueDate: string | null;
  /** The file handed over, downloaded through a signed link. Null until there is one. */
  file: { name: string; size: number } | null;
  /** What the client asked to change, when they did. */
  clientNote: string | null;
  submittedAt: string | null;
  respondedAt: string | null;
}

export interface ClientMilestone {
  id: string;
  title: string;
  /** What the step covers, so the client knows what was finished once it's done. */
  description: string | null;
  dueDate: string | null;
  completedAt: string | null;
}

/** Someone on the project team, as the client sees them: a name and a role. */
export interface ClientTeamMember {
  name: string;
  role: string;
}

export interface ClientProjectDetail extends ClientProject {
  deliverables: ClientDeliverable[];
  milestones: ClientMilestone[];
  team: ClientTeamMember[];
  latest: LatestProgress;
}

/**
 * The top of a client's project page, by the progress digest's rules: what was finished lately, what's next, what
 * waits for them and the next meetings. Each part is empty when the login may not see that part of the portal.
 */
export interface LatestProgress {
  /** Milestones finished in the last two weeks, newest first. */
  done: ClientMilestone[];
  next: ClientMilestone | null;
  awaitingYou: ClientDeliverable[];
  meetings: ClientMeeting[];
}

export interface PortalEvent {
  kind: PortalEventKind;
  label: string;
  at: string;
}

export interface PortalAlert {
  tone: "warning" | "danger" | "accent";
  message: string;
  href: string;
}

export interface PortalOverview {
  activeProjects: number;
  avgProgress: number;
  /** Zero for a login without the approvals permission. */
  awaitingApproval: number;
  /** Zero for a login without the messages permission. */
  unreadMessages: number;
  nextDeadline: { label: string; date: string } | null;
  projects: ClientProject[];
  activity: PortalEvent[];
  alerts: PortalAlert[];
}

/* Staff side: a client's portal logins, as the client page in the admin lists them. */

export interface PortalLoginRow {
  user_id: string;
  name: string;
  email: string;
  image: string | null;
  status: PortalUserStatus;
  last_login_at: Date | null;
  invite_expired: boolean | null;
}

export interface PortalLogin {
  userId: string;
  name: string;
  email: string;
  /** Their profile photo's address in the admin, or null when they haven't added one. */
  photo: string | null;
  status: PortalUserStatus;
  lastLoginAt: string | null;
  /** An invited login whose link has run out: send a new one. */
  inviteExpired: boolean;
}

/* Billing, as the portal shows it: the document and what is owed, nothing about who made it or why. */

export interface ClientInvoiceSummary {
  id: string;
  number: string;
  state: InvoiceState;
  issueDate: string;
  dueDate: string;
  total: number;
  amountPaid: number;
  balance: number;
  proposalNumber: string | null;
}

export interface ClientPayment {
  amount: number;
  method: PaymentMethod;
  paidOn: string;
  reference: string | null;
}

export interface ClientInvoice extends ClientInvoiceSummary {
  customer: BillingCustomer;
  items: LineItem[];
  totals: BillingTotals;
  notes: string | null;
  /** For the printable page (/invoice/[token]), which saves as a PDF. */
  publicToken: string;
  payments: ClientPayment[];
}

export interface ClientProposalSummary {
  id: string;
  number: string;
  title: string;
  state: ProposalState;
  total: number;
  validUntil: string;
  sentAt: string | null;
  respondedAt: string | null;
}

export interface ClientProposal extends ClientProposalSummary {
  status: ProposalStatus;
  customer: BillingCustomer;
  items: LineItem[];
  totals: BillingTotals;
  notes: string | null;
  terms: string | null;
  /** The client's own note when they answered. */
  responseNote: string | null;
  publicToken: string;
}

/* Documents */

export interface ClientDocumentRow {
  id: string;
  title: string;
  category: DocumentCategory;
  filename: string;
  mime_type: string;
  size_bytes: string;
  project_name: string | null;
  created_at: Date;
  from_client: boolean;
  shared_by_name: string | null;
  mine: boolean;
}

export interface ClientDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  filename: string;
  mimeType: string;
  size: number;
  projectName: string | null;
  sharedAt: string;
  /** Shared by someone at the client, not by the team. */
  fromClient: boolean;
  /** Who at the client shared it; the team's names stay off the portal. */
  sharedBy: string | null;
  /** Shared by the signed-in person, who may take it back. */
  mine: boolean;
}

/* Messages */

export interface PortalThreadRow {
  id: string;
  subject: string;
  project_id: string | null;
  project_name: string | null;
  last_message_at: Date;
  preview: string | null;
  unread: number;
  message_count: number;
}

export interface ClientThread {
  id: string;
  subject: string;
  /** Null for an older conversation about no project in particular. */
  projectId: string | null;
  projectName: string | null;
  lastMessageAt: string;
  /** The latest message the client may see, shortened. */
  preview: string | null;
  unread: number;
  messageCount: number;
}

export interface PortalMessageRow {
  id: string;
  author_type: MessageAuthorType;
  author_id: string | null;
  author_name: string | null;
  body: string;
  created_at: Date;
}

export interface PortalAttachmentRow {
  id: string;
  message_id: string;
  filename: string;
  size_bytes: string;
}

export interface ClientMessageAttachment {
  id: string;
  filename: string;
  size: number;
}

export interface ClientMessage {
  id: string;
  authorType: MessageAuthorType;
  authorName: string;
  /** Written by the signed-in person, shown on their side of the thread. */
  mine: boolean;
  body: string;
  createdAt: string;
  attachments: ClientMessageAttachment[];
}

export interface ClientThreadDetail {
  id: string;
  subject: string;
  projectName: string | null;
  messages: ClientMessage[];
}

/* Profile */

export interface PortalProfileRow {
  user_id: string;
  name: string;
  email: string;
  image: string | null;
  phone: string | null;
  job_title: string | null;
  company: string | null;
  client_name: string;
  client_email: string | null;
  client_phone: string | null;
  client_website: string | null;
}

export interface PortalProfile {
  name: string;
  email: string;
  /** Their profile photo's address, or null when they haven't added one. */
  photo: string | null;
  phone: string | null;
  jobTitle: string | null;
  /** The client's record, read-only here: the team keeps it up to date. */
  company: { name: string; email: string | null; phone: string | null; website: string | null };
}

/** A portal notification has the same shape as a staff one; it just belongs to a client login. */
export type PortalNotification = AdminNotification;

/* Staff side: client conversations in the admin's Messages inbox. Staff see every message, internal notes too. */

export interface StaffThreadRow {
  id: string;
  subject: string;
  client_id: string;
  client_name: string;
  project_id: string | null;
  project_name: string | null;
  last_message_at: Date;
  preview: string | null;
  last_author_type: MessageAuthorType | null;
  last_internal: boolean | null;
  message_count: number;
  unread: number;
}

export interface StaffThread {
  id: string;
  subject: string;
  clientId: string;
  clientName: string;
  projectId: string | null;
  projectName: string | null;
  lastMessageAt: string;
  preview: string | null;
  /** The newest message is the client's: it's waiting for the team. */
  awaitingReply: boolean;
  /** The newest message is an internal note. */
  lastInternal: boolean;
  messageCount: number;
  /** Client messages the signed-in staff member hasn't read. */
  unread: number;
}

export interface StaffMessageRow extends PortalMessageRow {
  internal: boolean;
}

export interface StaffMessage extends ClientMessage {
  /** A note for the team: the client never sees it. */
  internal: boolean;
}

export interface StaffThreadDetail {
  id: string;
  subject: string;
  clientId: string;
  clientName: string;
  projectId: string | null;
  projectName: string | null;
  messages: StaffMessage[];
}

export interface StaffThreadCounts {
  all: number;
  unread: number;
}

/** A meeting on one of the client's projects, without the team's notes. */
export interface PortalMeetingRow {
  id: string;
  project_id: string;
  project_name: string;
  title: string;
  starts_at: Date;
  ends_at: Date;
  meeting_url: string | null;
  status: MeetingStatus;
  client_booked: boolean;
  upcoming: boolean;
}

export interface ClientMeeting {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
  meetingUrl: string | null;
  status: MeetingStatus;
  /** Booked by someone at the client, not by the team. */
  bookedByYou: boolean;
  /** Still to come: scheduled and not yet over. */
  upcoming: boolean;
}
