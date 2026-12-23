import { CalendarClock, FileText, FolderKanban, LayoutDashboard, MessageSquare, PackageCheck, UserRound, UsersRound } from "lucide-react";
import type { DeliverableStatus, DocumentCategory, PortalUserStatus, ProjectStatus } from "@/types/models/portal";
import type { TeamRelationship, TeamRequestStatus } from "@/types/models/team-requests";
import type { FileKind, PortalNavItem } from "@/types/portal";
import type { BadgeTone } from "@/types/ui";

/** The portal's tabs; a tab with a permission shows only to logins that have it. Notifications open from the bell. */
export const portalNav: PortalNavItem[] = [
  { href: "/portal", label: "Overview", icon: LayoutDashboard },
  { href: "/portal/projects", label: "Projects", icon: FolderKanban },
  { href: "/portal/deliverables", label: "Deliverables", icon: PackageCheck },
  { href: "/portal/meetings", label: "Meetings", icon: CalendarClock, permission: "meetings" },
  { href: "/portal/messages", label: "Messages", icon: MessageSquare, permission: "messages" },
  { href: "/portal/documents", label: "Documents", icon: FileText, permission: "documents" },
  { href: "/portal/team", label: "Team", icon: UsersRound },
  { href: "/portal/profile", label: "Profile", icon: UserRound },
];

export const projectStatusLabels: Record<ProjectStatus, string> = {
  planning: "Planning",
  active: "In progress",
  on_hold: "On hold",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const projectStatusTones: Record<ProjectStatus, BadgeTone> = {
  planning: "neutral",
  active: "accent",
  on_hold: "warning",
  completed: "success",
  cancelled: "neutral",
};

export const deliverableStatusLabels: Record<DeliverableStatus, string> = {
  in_progress: "In progress",
  awaiting_approval: "Ready for your review",
  changes_requested: "Changes requested",
  approved: "Approved",
};

export const deliverableStatusTones: Record<DeliverableStatus, BadgeTone> = {
  in_progress: "neutral",
  awaiting_approval: "accent",
  changes_requested: "warning",
  approved: "success",
};

/** A file's kind in a word, beside its size. */
/** Requests for more changes one portal login can send in ten minutes, across every deliverable. */
export const PORTAL_ANSWER_LIMIT = 10;

/** The most requests for more changes one deliverable takes before it comes back for review; past that, a message. */
export const DELIVERABLE_REQUEST_LIMIT = 20;

/** A deliverable's three steps, as its card shows them (see deliverableStep). */
export const deliverableStepLabels = ["We make it", "Your review", "Approved"] as const;

export const fileKindLabels: Record<FileKind, string> = {
  pdf: "PDF",
  image: "Image",
  video: "Video",
  document: "Document",
  sheet: "Spreadsheet",
  slides: "Slides",
  archive: "Zip",
  other: "File",
};

export const documentCategoryLabels: Record<DocumentCategory, string> = {
  contract: "Contracts",
  brief: "Briefs",
  design: "Designs",
  report: "Reports",
  other: "Other files",
};

/** Profile photos: the types the picker takes, the largest file the server accepts (the browser shrinks it first), and the square it is stored at. */
export const PROFILE_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_PHOTO_SIZE = 256;

/** Documents are listed in this order of category. */
export const documentCategoryOrder: DocumentCategory[] = ["contract", "brief", "design", "report", "other"];

/** One document's kind, on its card. */
export const documentCategoryTags: Record<DocumentCategory, string> = {
  contract: "Contract",
  brief: "Brief",
  design: "Design",
  report: "Report",
  other: "File",
};

export const teamRelationshipLabels: Record<TeamRelationship, string> = {
  team_member: "Team member",
  partner: "Partner",
  stakeholder: "Stakeholder",
};

export const teamRequestStatusLabels: Record<TeamRequestStatus, string> = {
  pending: "Waiting for approval",
  approved: "Approved",
  rejected: "Not approved",
};

export const teamRequestStatusTones: Record<TeamRequestStatus, BadgeTone> = {
  pending: "warning",
  approved: "success",
  rejected: "neutral",
};

/** Team member requests a portal login can send an hour. */
export const PORTAL_TEAM_REQUEST_LIMIT = 5;

/** Most messages a client can send a minute, and uploads they can start in ten minutes. */
export const PORTAL_MESSAGE_LIMIT = 10;
export const PORTAL_UPLOAD_LIMIT = 15;

/** A portal login's state, on the client page in the admin. */
export const portalUserStatusLabels: Record<PortalUserStatus, string> = {
  active: "Active",
  invited: "Invited",
  suspended: "Suspended",
};

/** The same states, as the client's own Team page words them. */
export const teammateStatusLabels: Record<PortalUserStatus, string> = {
  active: "Active",
  invited: "Pending invite",
  suspended: "Suspended",
};

export const portalUserStatusTones: Record<PortalUserStatus, BadgeTone> = {
  active: "success",
  invited: "warning",
  suspended: "neutral",
};
