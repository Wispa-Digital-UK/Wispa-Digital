import { toDeliverableRequest } from "@/models/portal";
import type {
  Meeting,
  MeetingRow,
  Milestone,
  MilestoneRow,
  Project,
  ProjectContact,
  ProjectContactRow,
  ProjectRow,
  ProjectSummary,
  ProjectSummaryRow,
  StaffDeliverable,
  StaffDeliverableRow,
  StaffDocument,
  StaffDocumentRow,
  Task,
  TaskRow,
} from "@/types/models/projects";

export const TASKS_TABLE = "tasks";
export const MEETINGS_TABLE = "meetings";
export const PROJECT_CONTACTS_TABLE = "project_contacts";

/** Statuses a project is still running in: they get a health and count towards deadlines. */
export const RUNNING_PROJECT_STATUSES = ["planning", "active"] as const;

/**
 * A running project's health, for a query over projects `p` (null for one on hold, completed or cancelled):
 * off track when it is past its due date or has an overdue invoice; at risk when a task or milestone is late,
 * or it is due within a week and under 80% done.
 */
export const PROJECT_HEALTH_SQL = `case when p.status not in ('planning', 'active') then null
  when p.due_date < current_date then 'off_track'
  when exists (select 1 from tasks t where t.project_id = p.id and t.status <> 'done' and t.due_date < current_date)
    or exists (select 1 from project_milestones m where m.project_id = p.id and m.completed_at is null and m.due_date < current_date)
    or (p.due_date < current_date + 7 and p.progress < 80) then 'at_risk'
  else 'on_track' end`;

const toNumber = (value: string | null) => (value === null ? null : Number(value));

export const toProject = (row: ProjectRow): Project => ({
  id: row.id,
  clientId: row.client_id,
  clientName: row.client_name,
  name: row.name,
  summary: row.summary,
  status: row.status,
  progress: row.progress,
  startDate: row.start_date,
  dueDate: row.due_date,
  budget: toNumber(row.budget),
  internalNotes: row.internal_notes,
  clientVisible: row.client_visible,
  openTasks: row.open_tasks,
  overdueTasks: row.overdue_tasks,
  health: row.health,
  unreadThreads: row.unread_threads ?? 0,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const toProjectSummary = (row: ProjectSummaryRow): ProjectSummary => ({
  openTasks: row.open_tasks,
  overdueTasks: row.overdue_tasks,
  milestones: row.milestones,
  milestonesDone: row.milestones_done,
  nextMilestone: row.next_milestone ? { title: row.next_milestone, dueDate: row.next_milestone_due } : null,
  awaitingApproval: row.awaiting_approval,
  changesRequested: row.changes_requested,
  upcomingMeetings: row.upcoming_meetings,
  unreadThreads: row.unread_threads,
  awaitingReply: row.awaiting_reply,
  teamRequests: row.team_requests,
  contacts: row.contacts,
  files: row.files,
  recipient: row.recipient_email ? { contactId: row.contact_id, name: row.recipient_name ?? row.recipient_email, email: row.recipient_email } : null,
});

export const toTask = (row: TaskRow): Task => ({
  id: row.id,
  projectId: row.project_id,
  projectName: row.project_name,
  clientName: row.client_name,
  milestoneId: row.milestone_id,
  milestoneTitle: row.milestone_title,
  title: row.title,
  description: row.description,
  status: row.status,
  priority: row.priority,
  assigneeId: row.assignee_id,
  assigneeName: row.assignee_name,
  dueDate: row.due_date,
  labels: row.labels,
  checklist: Array.isArray(row.checklist) ? row.checklist : [],
  position: row.position,
  completedAt: row.completed_at,
  overdue: row.overdue,
  createdAt: row.created_at,
});

export const toMilestone = (row: MilestoneRow): Milestone => ({
  id: row.id,
  title: row.title,
  description: row.description,
  dueDate: row.due_date,
  completedAt: row.completed_at,
  position: row.position,
  clientVisible: row.client_visible,
  tasks: row.tasks,
  tasksDone: row.tasks_done,
  overdue: row.overdue,
});

export const toMeeting = (row: MeetingRow): Meeting => ({
  id: row.id,
  projectId: row.project_id,
  title: row.title,
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  meetingUrl: row.meeting_url,
  status: row.status,
  notes: row.notes,
  clientNotes: row.client_notes,
  clientBooked: row.client_booked,
  upcoming: row.upcoming,
  calBookingUid: row.cal_booking_uid,
  attendee: row.attendee_email ? { name: row.attendee_name, email: row.attendee_email } : null,
  createdByName: row.created_by_name,
});

export const toStaffDeliverable = (row: StaffDeliverableRow): StaffDeliverable => ({
  id: row.id,
  projectId: row.project_id,
  projectName: row.project_name,
  clientName: row.client_name,
  title: row.title,
  description: row.description,
  status: row.status,
  dueDate: row.due_date,
  submittedAt: row.submitted_at,
  approvedAt: row.approved_at,
  respondedAt: row.responded_at,
  clientNote: row.client_note,
  clientFile: row.client_file_name ? { name: row.client_file_name, size: Number(row.client_file_size ?? 0) } : null,
  requests: row.requests.map(toDeliverableRequest),
  internalNotes: row.internal_notes,
  clientVisible: row.client_visible,
  fileName: row.file_name,
  fileSize: toNumber(row.file_size),
  version: row.version,
  updatedAt: row.updated_at,
});

export const toStaffDocument = (row: StaffDocumentRow): StaffDocument => ({
  id: row.id,
  title: row.title,
  category: row.category,
  filename: row.filename,
  sizeBytes: Number(row.size_bytes),
  clientVisible: row.client_visible,
  fromClient: row.from_client,
  uploadedByName: row.uploaded_by_name,
  createdAt: row.created_at,
});

export const toProjectContact = (row: ProjectContactRow): ProjectContact => ({
  contactId: row.contact_id,
  name: row.name,
  role: row.role,
  email: row.email,
  phone: row.phone,
  isMain: row.is_main,
  login:
    row.login_user_id && row.login_status
      ? { userId: row.login_user_id, status: row.login_status, permissions: row.login_permissions ?? [], inviteExpired: Boolean(row.invite_expired) }
      : null,
});
