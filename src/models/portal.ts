import { photoUrl } from "@/lib/profile-photo";
import type { PortalActor } from "@/types/auth";
import type { Invoice, Payment, Proposal } from "@/types/models/billing";
import type {
  ClientDeliverable,
  ClientDocument,
  ClientDocumentRow,
  ClientInvoice,
  ClientInvoiceSummary,
  ClientMessage,
  ClientMeeting,
  ClientMessageAttachment,
  ClientMilestone,
  ClientProject,
  ClientProjectCard,
  ClientProposal,
  ClientProposalSummary,
  ClientTeamMember,
  ClientThread,
  PortalAttachmentRow,
  PortalDeliverableRow,
  PortalEvent,
  PortalEventRow,
  PortalLogin,
  PortalLoginRow,
  PortalMeetingRow,
  PortalMessageRow,
  PortalMilestoneRow,
  PortalProjectCardRow,
  PortalProfile,
  PortalProfileRow,
  PortalProjectRow,
  PortalTeamRow,
  PortalThreadRow,
  StaffMessage,
  StaffMessageRow,
  StaffThread,
  StaffThreadRow,
} from "@/types/models/portal";
import type { ActivityActor } from "@/types/services";

export const PORTAL_USERS_TABLE = "portal_users";
export const PROJECTS_TABLE = "projects";
export const DELIVERABLES_TABLE = "deliverables";
export const PORTAL_INVITES_TABLE = "portal_invites";
export const MILESTONES_TABLE = "project_milestones";
export const PROJECT_MEMBERS_TABLE = "project_members";
export const CLIENT_DOCUMENTS_TABLE = "client_documents";
export const MESSAGE_THREADS_TABLE = "message_threads";
export const MESSAGES_TABLE = "messages";
export const MESSAGE_ATTACHMENTS_TABLE = "message_attachments";
export const MESSAGE_READS_TABLE = "message_reads";

/**
 * How many messages in thread `t` person `$2` hasn't read: ones the client may see, by someone else, newer
 * than their last read. Needs the thread aliased `t`.
 */
/** How many client messages in thread `t` staff member `$1` hasn't read. Needs the thread aliased `t`. */
export const STAFF_UNREAD_SQL = `select count(*)::int from ${MESSAGES_TABLE} m
  where m.thread_id = t.id and m.author_type = 'client'
    and m.created_at > coalesce((select r.read_at from ${MESSAGE_READS_TABLE} r where r.thread_id = t.id and r.user_id = $1), '-infinity')`;

/**
 * A conversation or document (aliased `alias`) the client may see: one about no project, or about a project
 * shown to them. Work on a hidden project stays with the team until the project is shown.
 */
export const shownToClient = (alias: string) =>
  `(${alias}.project_id is null or exists (select 1 from ${PROJECTS_TABLE} sp where sp.id = ${alias}.project_id and sp.client_visible))`;

/**
 * True for a document someone at the client shared from their portal. Those go to the client's shared/ folder and the
 * team's to documents/; the server picks every path, so the folder says who shared a file.
 */
export const sharedByClient = (alias: string) => `(${alias}.path like 'portal/%/shared/%')`;

/** Where a client's shared files go in the private bucket. */
export const sharedFolder = (clientId: string) => `portal/${clientId}/shared/`;

/** Where a client's files go when they ask for changes to a deliverable. */
export const changesFolder = (clientId: string) => `portal/${clientId}/changes/`;

export const UNREAD_MESSAGES_SQL = `select count(*)::int from ${MESSAGES_TABLE} m
  where m.thread_id = t.id and not m.internal and m.author_id is distinct from $2
    and m.created_at > coalesce((select r.read_at from ${MESSAGE_READS_TABLE} r where r.thread_id = t.id and r.user_id = $2), '-infinity')`;

/*
 * DTO mappers for the portal. Each builds a new object from named fields only, so a column added to a
 * query later (a budget, an internal note) still can't ride along to the page.
 */

export const toClientProject = (row: PortalProjectRow): ClientProject => ({
  id: row.id,
  name: row.name,
  summary: row.summary,
  status: row.status,
  progress: row.progress,
  startDate: row.start_date,
  dueDate: row.due_date,
});

export const toClientDeliverable = (row: PortalDeliverableRow): ClientDeliverable => ({
  id: row.id,
  projectId: row.project_id,
  projectName: row.project_name,
  title: row.title,
  description: row.description,
  status: row.status,
  dueDate: row.due_date,
  file: row.file_name ? { name: row.file_name, size: Number(row.file_size ?? 0) } : null,
  clientNote: row.client_note,
  yourFile: row.client_file_name ? { name: row.client_file_name, size: Number(row.client_file_size ?? 0) } : null,
  submittedAt: row.submitted_at ? row.submitted_at.toISOString() : null,
  respondedAt: row.responded_at ? row.responded_at.toISOString() : null,
  approvedAt: row.approved_at ? row.approved_at.toISOString() : null,
});

export const toClientMilestone = (row: PortalMilestoneRow): ClientMilestone => ({
  id: row.id,
  title: row.title,
  description: row.description,
  dueDate: row.due_date,
  completedAt: row.completed_at ? row.completed_at.toISOString() : null,
});

export const toClientTeamMember = (row: PortalTeamRow): ClientTeamMember => ({ name: row.name, role: row.role });

const isoOrNull = (value: Date | null) => (value ? value.toISOString() : null);

/* Billing: built from the staff-side records, keeping only what is printed on the document or owed. */

export const toClientInvoiceSummary = (invoice: Invoice): ClientInvoiceSummary => ({
  id: invoice.id,
  number: invoice.number,
  state: invoice.state,
  issueDate: invoice.issueDate,
  dueDate: invoice.dueDate,
  total: invoice.totals.total,
  amountPaid: invoice.amountPaid,
  balance: invoice.balance,
  proposalNumber: invoice.proposalNumber,
});

export const toClientInvoice = (invoice: Invoice, payments: Payment[]): ClientInvoice => ({
  ...toClientInvoiceSummary(invoice),
  customer: invoice.customer,
  items: invoice.items,
  totals: invoice.totals,
  notes: invoice.notes,
  publicToken: invoice.publicToken,
  payments: payments.map((payment) => ({ amount: payment.amount, method: payment.method, paidOn: payment.paidOn, reference: payment.reference })),
});

export const toClientProposalSummary = (proposal: Proposal): ClientProposalSummary => ({
  id: proposal.id,
  number: proposal.number,
  title: proposal.title,
  state: proposal.state,
  total: proposal.totals.total,
  validUntil: proposal.validUntil,
  sentAt: isoOrNull(proposal.sentAt),
  respondedAt: isoOrNull(proposal.respondedAt),
});

export const toClientProposal = (proposal: Proposal): ClientProposal => ({
  ...toClientProposalSummary(proposal),
  status: proposal.status,
  customer: proposal.customer,
  items: proposal.items,
  totals: proposal.totals,
  notes: proposal.notes,
  terms: proposal.terms,
  responseNote: proposal.responseNote,
  publicToken: proposal.publicToken,
});

export const toClientDocument = (row: ClientDocumentRow): ClientDocument => ({
  id: row.id,
  title: row.title,
  category: row.category,
  filename: row.filename,
  mimeType: row.mime_type,
  size: Number(row.size_bytes),
  projectId: row.project_id,
  projectName: row.project_name,
  sharedAt: row.created_at.toISOString(),
  fromClient: row.from_client,
  sharedBy: row.shared_by_name,
  mine: row.mine,
});

export const toClientThread = (row: PortalThreadRow): ClientThread => ({
  id: row.id,
  subject: row.subject,
  projectId: row.project_id,
  projectName: row.project_name,
  lastMessageAt: row.last_message_at.toISOString(),
  preview: row.preview,
  unread: row.unread,
  messageCount: row.message_count,
});

const toClientAttachment = (row: PortalAttachmentRow): ClientMessageAttachment => ({ id: row.id, filename: row.filename, size: Number(row.size_bytes) });

/** One message for the signed-in person. Staff are shown by name only; `mine` marks their own. */
export const toClientMessage = (row: PortalMessageRow, attachments: PortalAttachmentRow[], userId: string): ClientMessage => ({
  id: row.id,
  authorType: row.author_type,
  authorName: row.author_name ?? (row.author_type === "staff" ? "Wispa team" : "Former contact"),
  mine: row.author_id === userId,
  body: row.body,
  createdAt: row.created_at.toISOString(),
  attachments: attachments.filter((file) => file.message_id === row.id).map(toClientAttachment),
});

/* Staff side: the admin's Messages inbox. */

export const toStaffThread = (row: StaffThreadRow): StaffThread => ({
  id: row.id,
  subject: row.subject,
  clientId: row.client_id,
  clientName: row.client_name,
  projectId: row.project_id,
  projectName: row.project_name,
  lastMessageAt: row.last_message_at.toISOString(),
  preview: row.preview,
  awaitingReply: row.last_author_type === "client",
  lastInternal: Boolean(row.last_internal),
  messageCount: row.message_count,
  unread: row.unread,
});

/** One message for a staff member; `mine` marks their own. Internal notes are flagged, not hidden. */
export const toStaffMessage = (row: StaffMessageRow, attachments: PortalAttachmentRow[], userId: string): StaffMessage => ({
  ...toClientMessage(row, attachments, userId),
  internal: row.internal,
});

export const toPortalProfile = (row: PortalProfileRow): PortalProfile => ({
  name: row.name,
  email: row.email,
  photo: photoUrl("/portal/photos", row.user_id, row.image),
  phone: row.phone,
  jobTitle: row.job_title,
  company: { name: row.company ?? row.client_name, email: row.client_email, phone: row.client_phone, website: row.client_website },
});

export const toPortalEvent = (row: PortalEventRow): PortalEvent => ({
  kind: row.kind,
  title: row.title,
  projectId: row.project_id,
  projectName: row.project_name,
  at: row.at.toISOString(),
});

/**
 * A project's card. `withMilestones` is the login's milestones permission: without it the card says nothing about
 * steps, not even when one was last finished.
 */
export const toClientProjectCard = (row: PortalProjectCardRow, withMilestones: boolean): ClientProjectCard => {
  const moved = [row.updated_at, row.deliverable_changed, withMilestones ? row.milestone_last_done : null].filter((date): date is Date => date !== null);
  return {
    ...toClientProject(row),
    milestones: withMilestones
      ? { done: row.milestones_done, total: row.milestones_total, next: row.next_title ? { title: row.next_title, dueDate: row.next_due } : null }
      : null,
    awaitingYou: row.awaiting,
    team: row.team ?? [],
    updatedAt: new Date(Math.max(...moved.map((date) => date.getTime()))).toISOString(),
  };
};

/** Staff side: one of a client's portal logins, for the client page in the admin. */
export const toPortalLogin = (row: PortalLoginRow): PortalLogin => ({
  userId: row.user_id,
  name: row.name,
  email: row.email,
  photo: photoUrl("/admin/photos", row.user_id, row.image),
  status: row.status,
  lastLoginAt: row.last_login_at ? row.last_login_at.toISOString() : null,
  inviteExpired: row.status === "invited" && Boolean(row.invite_expired),
});

/** The activity log's actor for something a signed-in client did: logged with `actor_type = 'client'`. */
export const toClientActivityActor = (actor: PortalActor): ActivityActor => ({ userId: actor.userId, email: actor.email, type: "client" });

export const toClientMeeting = (row: PortalMeetingRow): ClientMeeting => ({
  id: row.id,
  projectId: row.project_id,
  projectName: row.project_name,
  title: row.title,
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  meetingUrl: row.meeting_url,
  status: row.status,
  bookedByYou: row.client_booked,
  upcoming: row.upcoming,
  notes: row.client_notes,
  viaCal: row.cal_booking_uid !== null,
  change: null,
});
