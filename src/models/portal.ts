import type {
  ClientDeliverable,
  ClientProject,
  PortalDeliverableRow,
  PortalEvent,
  PortalEventRow,
  PortalLogin,
  PortalLoginRow,
  PortalProjectRow,
} from "@/types/models/portal";

export const PORTAL_USERS_TABLE = "portal_users";
export const PROJECTS_TABLE = "projects";
export const DELIVERABLES_TABLE = "deliverables";
export const PORTAL_INVITES_TABLE = "portal_invites";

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
  title: row.title,
  description: row.description,
  status: row.status,
  dueDate: row.due_date,
});

export const toPortalEvent = (row: PortalEventRow): PortalEvent => ({
  kind: row.kind,
  label: row.label,
  amount: row.amount === null ? null : Number(row.amount),
  at: row.at.toISOString(),
});

/** Staff side: one of a client's portal logins, for the client page in the admin. */
export const toPortalLogin = (row: PortalLoginRow): PortalLogin => ({
  userId: row.user_id,
  name: row.name,
  email: row.email,
  status: row.status,
  lastLoginAt: row.last_login_at ? row.last_login_at.toISOString() : null,
  inviteExpired: row.status === "invited" && Boolean(row.invite_expired),
});
