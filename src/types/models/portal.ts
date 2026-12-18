export const PROJECT_STATUSES = ["planning", "active", "on_hold", "completed", "cancelled"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const DELIVERABLE_STATUSES = ["in_progress", "awaiting_approval", "changes_requested", "approved"] as const;
export type DeliverableStatus = (typeof DELIVERABLE_STATUSES)[number];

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
  title: string;
  description: string | null;
  status: DeliverableStatus;
  due_date: string | null;
}

export interface PortalStatsRow {
  active_projects: number;
  avg_progress: number;
  outstanding: string;
  awaiting_approval: number;
  overdue_invoices: number;
  overdue_amount: string;
  open_proposals: number;
}

export interface PortalDeadlineRow {
  label: string;
  due_date: string;
}

export type PortalEventKind =
  | "invoice_sent"
  | "payment"
  | "proposal_sent"
  | "proposal_accepted"
  | "proposal_declined"
  | "deliverable_ready"
  | "deliverable_approved";

export interface PortalEventRow {
  kind: PortalEventKind;
  label: string;
  amount: string | null;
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
  title: string;
  description: string | null;
  status: DeliverableStatus;
  dueDate: string | null;
}

export interface ClientProjectDetail extends ClientProject {
  deliverables: ClientDeliverable[];
}

export interface PortalEvent {
  kind: PortalEventKind;
  label: string;
  amount: number | null;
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
  outstanding: number;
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
  status: PortalUserStatus;
  last_login_at: Date | null;
  invite_expired: boolean | null;
}

export interface PortalLogin {
  userId: string;
  name: string;
  email: string;
  status: PortalUserStatus;
  lastLoginAt: string | null;
  /** An invited login whose link has run out: send a new one. */
  inviteExpired: boolean;
}
