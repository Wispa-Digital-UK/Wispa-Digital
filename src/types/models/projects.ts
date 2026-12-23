import type { ActivityEntry } from "@/types/models/system";
import type { DeliverableRequest, DeliverableRequestRow, DeliverableStatus, DocumentCategory, PortalUserStatus, ProjectStatus } from "@/types/models/portal";

/*
 * The project workspace, as the team sees it. Unlike the portal's rows these carry budget, internal notes,
 * tasks and who did what: they only ever reach admin pages.
 */

export const TASK_STATUSES = ["backlog", "todo", "in_progress", "review", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const MEETING_STATUSES = ["scheduled", "completed", "cancelled"] as const;
export type MeetingStatus = (typeof MEETING_STATUSES)[number];

/** What a portal login may do besides seeing its projects. finance is retired (see retiredPortalPermissions). */
export const PORTAL_PERMISSIONS = ["finance", "approvals", "messages", "milestones", "meetings", "documents"] as const;
export type PortalPermission = (typeof PORTAL_PERMISSIONS)[number];

/** How a project is going, worked out from its dates, tasks and milestones. */
export type ProjectHealth = "on_track" | "at_risk" | "off_track";

/** What a project can be waiting on, for the projects list's filter and the dashboard's priorities. */
export const PROJECT_ATTENTION = ["reply", "changes", "approval", "late", "due"] as const;
export type ProjectAttention = (typeof PROJECT_ATTENTION)[number];

export const PROJECT_TABS = ["overview", "board", "files", "meetings", "inbox", "people"] as const;
export type ProjectTab = (typeof PROJECT_TABS)[number];

// --- Projects -----------------------------------------------------------------

export interface ProjectRow {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  summary: string | null;
  status: ProjectStatus;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  budget: string | null;
  internal_notes: string | null;
  client_visible: boolean;
  open_tasks: number;
  overdue_tasks: number;
  health: ProjectHealth | null;
  /** Only on the projects list. */
  unread_threads?: number;
  created_at: Date;
  updated_at: Date;
}

export interface Project {
  id: string;
  clientId: string;
  clientName: string;
  name: string;
  summary: string | null;
  status: ProjectStatus;
  progress: number;
  /** yyyy-mm-dd. */
  startDate: string | null;
  dueDate: string | null;
  budget: number | null;
  internalNotes: string | null;
  clientVisible: boolean;
  openTasks: number;
  overdueTasks: number;
  /** Null once a project is on hold, completed or cancelled. */
  health: ProjectHealth | null;
  /** Conversations with client messages the staff member hasn't read (projects list only, else 0). */
  unreadThreads: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Counts for the projects list's status tabs. */
export type ProjectCounts = Record<ProjectStatus | "all", number>;

/** The workspace's tab badges and the Overview's figures. */
export interface ProjectSummaryRow {
  open_tasks: number;
  overdue_tasks: number;
  milestones: number;
  milestones_done: number;
  next_milestone: string | null;
  next_milestone_due: string | null;
  awaiting_approval: number;
  changes_requested: number;
  upcoming_meetings: number;
  unread_threads: number;
  awaiting_reply: number;
  team_requests: number;
  contacts: number;
  files: number;
  contact_id: string | null;
  recipient_name: string | null;
  recipient_email: string | null;
}

export interface ProjectSummary {
  openTasks: number;
  overdueTasks: number;
  milestones: number;
  milestonesDone: number;
  nextMilestone: { title: string; dueDate: string | null } | null;
  awaitingApproval: number;
  changesRequested: number;
  upcomingMeetings: number;
  unreadThreads: number;
  /** Conversations where the client wrote last. */
  awaitingReply: number;
  /** The client's team member requests waiting for a decision. */
  teamRequests: number;
  contacts: number;
  files: number;
  /** Who project emails go to: the main contact (contactId set) or the client's billing email. */
  recipient: { contactId: string | null; name: string; email: string } | null;
}

// --- Tasks --------------------------------------------------------------------

export interface ChecklistItem {
  text: string;
  done: boolean;
}

export interface TaskRow {
  id: string;
  project_id: string;
  project_name: string;
  client_name: string;
  milestone_id: string | null;
  milestone_title: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  labels: string[];
  checklist: ChecklistItem[];
  position: number;
  completed_at: Date | null;
  overdue: boolean;
  created_at: Date;
}

export interface Task {
  id: string;
  projectId: string;
  projectName: string;
  clientName: string;
  milestoneId: string | null;
  milestoneTitle: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  assigneeName: string | null;
  /** yyyy-mm-dd. */
  dueDate: string | null;
  labels: string[];
  checklist: ChecklistItem[];
  position: number;
  completedAt: Date | null;
  /** Not done and past its due date. */
  overdue: boolean;
  createdAt: Date;
}

export type TaskBoard = Record<TaskStatus, Task[]>;

// --- Milestones ---------------------------------------------------------------

export interface MilestoneRow {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  completed_at: Date | null;
  position: number;
  client_visible: boolean;
  tasks: number;
  tasks_done: number;
  overdue: boolean;
}

export interface Milestone {
  id: string;
  title: string;
  /** What the step covers, in words the client reads. */
  description: string | null;
  dueDate: string | null;
  completedAt: Date | null;
  position: number;
  clientVisible: boolean;
  tasks: number;
  tasksDone: number;
  overdue: boolean;
}

// --- Meetings -----------------------------------------------------------------

export interface MeetingRow {
  id: string;
  project_id: string;
  title: string;
  starts_at: Date;
  ends_at: Date;
  client_notes: string | null;
  meeting_url: string | null;
  status: MeetingStatus;
  notes: string | null;
  client_booked: boolean;
  /** Still to come: scheduled and not yet over. */
  upcoming: boolean;
  cal_booking_uid: string | null;
  attendee_name: string | null;
  attendee_email: string | null;
  created_by_name: string | null;
}

export interface Meeting {
  id: string;
  projectId: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
  meetingUrl: string | null;
  status: MeetingStatus;
  notes: string | null;
  /** Notes the client reads in their portal; `notes` stays with the team. */
  clientNotes: string | null;
  clientBooked: boolean;
  upcoming: boolean;
  /** Set when the meeting is a Cal.com booking: its times and cancellation then come from Cal.com. */
  calBookingUid: string | null;
  /** Who booked it through Cal.com. */
  attendee: { name: string | null; email: string } | null;
  createdByName: string | null;
}

// --- Files --------------------------------------------------------------------

export interface StaffDeliverableRow {
  id: string;
  project_id: string;
  project_name: string;
  client_name: string;
  title: string;
  description: string | null;
  status: DeliverableStatus;
  due_date: string | null;
  submitted_at: Date | null;
  approved_at: Date | null;
  responded_at: Date | null;
  client_note: string | null;
  internal_notes: string | null;
  client_visible: boolean;
  file_name: string | null;
  file_size: string | null;
  client_file_name: string | null;
  client_file_size: string | null;
  requests: DeliverableRequestRow[];
  version: number;
  updated_at: Date;
}

export interface StaffDeliverable {
  id: string;
  projectId: string;
  projectName: string;
  clientName: string;
  title: string;
  description: string | null;
  status: DeliverableStatus;
  dueDate: string | null;
  submittedAt: Date | null;
  approvedAt: Date | null;
  respondedAt: Date | null;
  clientNote: string | null;
  /** The file the client attached when asking for changes, downloaded with `?file=client`. */
  clientFile: { name: string; size: number } | null;
  /** More changes the client asked for since their first answer, oldest first. */
  requests: DeliverableRequest[];
  internalNotes: string | null;
  clientVisible: boolean;
  fileName: string | null;
  fileSize: number | null;
  version: number;
  updatedAt: Date;
}

export interface StaffDocumentRow {
  id: string;
  title: string;
  category: DocumentCategory;
  filename: string;
  size_bytes: string;
  client_visible: boolean;
  from_client: boolean;
  uploaded_by_name: string | null;
  created_at: Date;
}

export interface StaffDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  filename: string;
  sizeBytes: number;
  clientVisible: boolean;
  /** Shared by the client from their portal, not uploaded by the team. */
  fromClient: boolean;
  uploadedByName: string | null;
  createdAt: Date;
}

// --- Contacts -----------------------------------------------------------------

export interface ProjectContactRow {
  contact_id: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  is_main: boolean;
  login_user_id: string | null;
  login_status: PortalUserStatus | null;
  login_permissions: PortalPermission[] | null;
  invite_expired: boolean | null;
}

/** One of the client's people on a project, with their portal login when they have one (matched by email). */
export interface ProjectContact {
  contactId: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  isMain: boolean;
  login: { userId: string; status: PortalUserStatus; permissions: PortalPermission[]; inviteExpired: boolean } | null;
}

/** The project's history and what the progress digest would say. */
export interface ProjectAudit {
  entries: ActivityEntry[];
  total: number;
}
