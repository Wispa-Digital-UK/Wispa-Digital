import { ATTACHMENT_ACCEPT, ATTACHMENT_MIME_TYPES } from "@/config/options";
import type { BoardStage } from "@/types/admin";
import type { DeliverableStatus } from "@/types/models/portal";
import { PORTAL_PERMISSIONS, type MeetingStatus, type PortalPermission, type ProjectAttention, type ProjectHealth, type ProjectTab, type TaskPriority, type TaskStatus } from "@/types/models/projects";
import type { UploadRules } from "@/types/services";
import type { BadgeTone } from "@/types/ui";

/** The task board's columns, in order, each with its own colour (the label always sits beside it). */
export const taskStages: Record<TaskStatus, BoardStage> = {
  backlog: {
    label: "Backlog",
    hint: "Not planned yet",
    dot: "bg-slate-400 shadow-[0_0_10px_var(--color-slate-400)]",
    tint: "from-slate-400/[0.08]",
    avatar: "from-slate-300 to-slate-500 shadow-[0_8px_20px_-10px_var(--color-slate-400)]",
    glow: "hover:border-slate-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-slate-400)]",
    chip: "bg-ink-50 text-ink-700 ring-ink-200",
  },
  todo: {
    label: "To do",
    hint: "Ready to start",
    dot: "bg-sky-400 shadow-[0_0_10px_var(--color-sky-400)]",
    tint: "from-sky-400/[0.09]",
    avatar: "from-sky-300 to-blue-500 shadow-[0_8px_20px_-10px_var(--color-sky-400)]",
    glow: "hover:border-sky-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-sky-400)]",
    chip: "bg-sky-50 text-sky-700 ring-sky-200",
  },
  in_progress: {
    label: "In progress",
    hint: "Being worked on",
    dot: "bg-teal-400 shadow-[0_0_10px_var(--color-teal-400)]",
    tint: "from-teal-400/[0.09]",
    avatar: "from-teal-300 to-cyan-500 shadow-[0_8px_20px_-10px_var(--color-teal-400)]",
    glow: "hover:border-teal-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-teal-400)]",
    chip: "bg-accent-50 text-accent-700 ring-accent-200",
  },
  review: {
    label: "Review",
    hint: "Waiting for a check",
    dot: "bg-violet-400 shadow-[0_0_10px_var(--color-violet-400)]",
    tint: "from-violet-400/[0.09]",
    avatar: "from-violet-300 to-purple-500 shadow-[0_8px_20px_-10px_var(--color-violet-400)]",
    glow: "hover:border-violet-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-violet-400)]",
    chip: "bg-violet-50 text-violet-700 ring-violet-200",
  },
  done: {
    label: "Done",
    hint: "Finished",
    dot: "bg-emerald-400 shadow-[0_0_10px_var(--color-emerald-400)]",
    tint: "from-emerald-400/[0.09]",
    avatar: "from-emerald-300 to-green-500 shadow-[0_8px_20px_-10px_var(--color-emerald-400)]",
    glow: "hover:border-emerald-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-emerald-400)]",
    chip: "bg-success-50 text-success-700 ring-success-600/20",
  },
};

export const taskStatusLabels = Object.fromEntries(Object.entries(taskStages).map(([status, stage]) => [status, stage.label])) as Record<TaskStatus, string>;

export const taskPriorityLabels: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

/** Priority tags on cards and rows; medium shows none. */
export const taskPriorityTags: Record<TaskPriority, string> = {
  low: "bg-ink-950/[0.03] text-ink-600 ring-ink-950/[0.06]",
  medium: "bg-teal-400/10 text-teal-700 ring-teal-400/25 dark:text-teal-300",
  high: "bg-amber-400/10 text-amber-700 ring-amber-400/25 dark:text-amber-300",
  urgent: "bg-danger-50 text-danger-600 ring-danger-600/20",
};

export const projectHealthLabels: Record<ProjectHealth, string> = {
  on_track: "On track",
  at_risk: "At risk",
  off_track: "Off track",
};

export const projectHealthTones: Record<ProjectHealth, BadgeTone> = {
  on_track: "success",
  at_risk: "warning",
  off_track: "danger",
};

export const projectHealthHints: Record<ProjectHealth, string> = {
  on_track: "Nothing is late.",
  at_risk: "A task or milestone is late, or it is due within a week and not 80% done.",
  off_track: "Past its due date.",
};

/** How the team reads a deliverable's state (the portal words it for the client). */
export const staffDeliverableLabels: Record<DeliverableStatus, string> = {
  in_progress: "In progress",
  awaiting_approval: "Submitted",
  changes_requested: "Changes requested",
  approved: "Approved",
};

export const meetingStatusLabels: Record<MeetingStatus, string> = {
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const meetingStatusTones: Record<MeetingStatus, BadgeTone> = {
  scheduled: "accent",
  completed: "success",
  cancelled: "neutral",
};

/** The projects list's attention filter, as its notice reads ("Showing projects …"). */
export const projectAttentionLabels: Record<ProjectAttention, string> = {
  reply: "where the client is waiting for a reply",
  changes: "with deliverables sent back for changes",
  approval: "with deliverables waiting on the client",
  late: "past their due date",
  due: "due in the next 7 days",
};

/**
 * Portal permissions taken out with the modules they opened (finance went with invoices and proposals). A login that
 * still has one stored simply doesn't get it.
 */
export const retiredPortalPermissions: readonly PortalPermission[] = ["finance"];

/** The portal permissions the team can give, in order. */
export const activePortalPermissions = PORTAL_PERMISSIONS.filter((permission) => !retiredPortalPermissions.includes(permission));

/** What each portal permission lets a client login do. */
export const portalPermissionLabels: Record<PortalPermission, { label: string; description: string }> = {
  finance: { label: "Finance", description: "Invoices, payments and proposals" },
  approvals: { label: "Approvals", description: "Approve or send back deliverables" },
  messages: { label: "Messages", description: "Read and write to the team" },
  milestones: { label: "Milestones", description: "See each project’s milestones" },
  meetings: { label: "Meetings", description: "See and book calls with the team" },
  documents: { label: "Documents", description: "Download documents and share files with the team" },
};

export const projectTabLabels: Record<ProjectTab, string> = {
  overview: "Overview",
  board: "Board",
  files: "Files",
  meetings: "Meetings",
  inbox: "Inbox",
  people: "People & log",
};

/**
 * Tab names the workspace used before it had six, so old links and notifications still open the right place
 * (`?tab=tasks&task=…` lands on the board with the task open).
 */
export const formerProjectTabs: Record<string, ProjectTab> = {
  tasks: "board",
  milestones: "board",
  messages: "inbox",
  emails: "inbox",
  contacts: "people",
  audit: "people",
  invoices: "overview",
  proposals: "overview",
};

/** Meeting lengths offered when one is added by hand, in minutes. */
export const meetingLengths = [15, 30, 45, 60, 90, 120] as const;

/** Largest file the team can upload to a project (deliverables and documents). */
export const PROJECT_FILE_MAX_BYTES = 50 * 1024 * 1024;

/** Videos on a project (the private bucket takes them; messages and enquiries don't). 50 MB is the Supabase free plan's largest file. */
export const PROJECT_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"] as const;
export const PROJECT_FILE_MIME_TYPES = [...ATTACHMENT_MIME_TYPES, ...PROJECT_VIDEO_TYPES] as const;

/** Deliverables, documents and files a client shares: what a message may carry, plus videos, up to 50 MB. */
export const PROJECT_FILE_RULES: UploadRules = { types: PROJECT_FILE_MIME_TYPES, maxBytes: PROJECT_FILE_MAX_BYTES, kinds: "PDFs, Office files, images, videos, text or a zip" };
/** What the project file pickers offer; the rules are checked again before uploading. */
export const PROJECT_FILE_ACCEPT = `${ATTACHMENT_ACCEPT},.mp4,.mov,.webm`;

/** History entries per page on a project's People & log tab. */
export const AUDIT_PAGE_SIZE = 30;

/** How far back "Finished lately" looks, in the progress digest and on the client's project page alike. */
export const RECENT_PROGRESS_DAYS = 14;

/** Upcoming meetings the digest and the client's project page list. */
export const UPCOMING_MEETINGS_SHOWN = 3;
